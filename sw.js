// Service worker do app dos pais (escopo: /responsavel).
// Páginas: busca na rede primeiro e usa a cópia guardada quando está sem internet.
// Arquivos de /assets/ têm o nome com hash, então podem vir direto do cache.
const CACHE = "brsoccer-pais-v1";
const SHELL = new URL("responsavel", self.registration.scope).href + "#shell";

self.addEventListener("install", () => self.skipWaiting());

self.addEventListener("activate", (e) => {
  e.waitUntil(
    (async () => {
      for (const k of await caches.keys()) if (k !== CACHE) await caches.delete(k);
      await self.clients.claim();
    })(),
  );
});

self.addEventListener("fetch", (e) => {
  const req = e.request;
  const url = new URL(req.url);
  if (req.method !== "GET" || url.origin !== location.origin) return;

  if (req.mode === "navigate") {
    e.respondWith(
      fetch(req)
        .then((res) => {
          const copia = res.clone();
          caches.open(CACHE).then((c) => c.put(SHELL, copia));
          return res;
        })
        .catch(async () => (await caches.match(SHELL)) ?? Response.error()),
    );
    return;
  }

  if (url.pathname.includes("/assets/") || url.pathname.includes("/icons/")) {
    e.respondWith(
      caches.open(CACHE).then(async (c) => {
        const salvo = await c.match(req);
        if (salvo) return salvo;
        const res = await fetch(req);
        if (res.ok) c.put(req, res.clone());
        return res;
      }),
    );
  }
});
