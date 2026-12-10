const CACHE="tt27-v3";
const APP_URL="/TeamTracker27/index.html";
const ASSETS=[
  APP_URL,
  "https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js"
];

self.addEventListener("install",e=>{
  e.waitUntil(caches.open(CACHE).then(c=>c.addAll(ASSETS)).then(()=>self.skipWaiting()));
});
self.addEventListener("activate",e=>{
  e.waitUntil(
    caches.keys().then(keys=>Promise.all(keys.filter(k=>k!==CACHE).map(k=>caches.delete(k))))
      .then(()=>self.clients.claim())
  );
});
self.addEventListener("fetch",e=>{
  const url=new URL(e.request.url);
  // Network-first for same-origin HTML (always get latest app)
  if(url.origin===location.origin&&url.pathname===APP_URL){
    e.respondWith(
      fetch(e.request).then(r=>{
        const clone=r.clone();
        caches.open(CACHE).then(c=>c.put(e.request,clone));
        return r;
      }).catch(()=>caches.match(e.request))
    );
    return;
  }
  // Cache-first for the self-hosted receipt reader (large, never changes per version)
  if(url.origin===location.origin&&url.pathname.startsWith("/TeamTracker27/ocr/")){
    e.respondWith(caches.match(e.request).then(r=>r||fetch(e.request).then(fr=>{
      if(fr.ok){const clone=fr.clone();caches.open(CACHE).then(c=>c.put(e.request,clone));}
      return fr;
    })));
    return;
  }
  // Cache-first for CDN assets (jsPDF) only — never cache API calls (Nominatim, OSRM, sync)
  if(url.hostname==="cdnjs.cloudflare.com"){
    e.respondWith(
      caches.match(e.request).then(r=>r||fetch(e.request).then(fr=>{
        const clone=fr.clone();
        caches.open(CACHE).then(c=>c.put(e.request,clone));
        return fr;
      }))
    );
    return;
  }
  if(url.origin!==location.origin)return;
  // Everything else: network with cache fallback
  e.respondWith(
    fetch(e.request).catch(()=>caches.match(e.request))
  );
});
