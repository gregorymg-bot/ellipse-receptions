// Service worker de l'application Notes de frais GRBJ : ouverture hors connexion et mises à jour automatiques.
const VERSION = "grbj-frais-2026-12-07e";
const SHELL = ["./", "./index.html", "./logo-grbj.webp", "./manifest.webmanifest", "./icon-192.png", "./icon-512.png", "./apple-touch-icon.png"];
const LIBRARIES = "https://cdn.jsdelivr.net/npm/";

self.addEventListener("install", event => {
  event.waitUntil(caches.open(VERSION).then(cache => cache.addAll(SHELL)).then(() => self.skipWaiting()));
});

self.addEventListener("activate", event => {
  event.waitUntil(caches.keys()
    .then(keys => Promise.all(keys.filter(key => key !== VERSION).map(key => caches.delete(key))))
    .then(() => self.clients.claim()));
});

self.addEventListener("fetch", event => {
  const request = event.request;
  if (request.method !== "GET") return;
  const url = new URL(request.url);
  // Page de l'application : la version en ligne d'abord, la copie locale sans réseau.
  if (request.mode === "navigate" || (url.origin === location.origin && url.pathname.endsWith("/index.html"))) {
    event.respondWith(fetch(request).then(response => {
      if (response.ok) { const copy = response.clone(); caches.open(VERSION).then(cache => cache.put("./index.html", copy)); }
      return response;
    }).catch(() => caches.match("./index.html")));
    return;
  }
  // Logo, icônes et bibliothèques de lecture des PDF et des factures : copie locale, mise à jour en arrière-plan.
  if (url.origin === location.origin || request.url.startsWith(LIBRARIES)) {
    event.respondWith(caches.open(VERSION).then(async cache => {
      const cached = await cache.match(request);
      const network = fetch(request).then(response => {
        if (response.ok) cache.put(request, response.clone());
        return response;
      }).catch(() => cached);
      return cached || network;
    }));
  }
});
