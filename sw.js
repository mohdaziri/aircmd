// GestureCast service worker: membolehkan pemasangan sebagai aplikasi & mula pantas.
// index.html: rangkaian dahulu (sentiasa versi terkini), cache jika luar talian.
// Pustaka & model CDN (berversi): cache dahulu, jadi kamera & pengesan tangan sedia lebih cepat.
const VER = "gc-4030fba833";
const SHELL = ["./", "./manifest.webmanifest", "./icon-192.png", "./icon-512.png"];
const CDN = /^https:\/\/(cdn\.jsdelivr\.net|storage\.googleapis\.com)\//;

self.addEventListener("install", e => {
  e.waitUntil(caches.open(VER).then(c => c.addAll(SHELL)).then(() => self.skipWaiting()));
});
self.addEventListener("activate", e => {
  e.waitUntil(caches.keys()
    .then(ks => Promise.all(ks.filter(k => k.startsWith("gc-") && k !== VER && k !== "gc-cdn").map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});
self.addEventListener("fetch", e => {
  const r = e.request;
  if (r.method !== "GET") return;
  const url = new URL(r.url);
  if (url.origin === location.origin && (r.mode === "navigate" || url.pathname.endsWith("/") || url.pathname.endsWith(".html"))) {
    e.respondWith(fetch(r).then(res => {
      if (res.ok) { const cp = res.clone(); caches.open(VER).then(c => c.put("./", cp)); }
      return res;
    }).catch(() => caches.match("./")));
    return;
  }
  if (CDN.test(r.url)) {
    e.respondWith(caches.open("gc-cdn").then(async c => {
      const hit = await c.match(r);
      if (hit) return hit;
      const res = await fetch(r);
      if (res.ok && res.type !== "opaque") c.put(r, res.clone());
      return res;
    }));
    return;
  }
  if (url.origin === location.origin && SHELL.some(p => url.pathname.endsWith(p.slice(1)))) {
    e.respondWith(caches.match(r).then(hit => hit || fetch(r)));
  }
});
