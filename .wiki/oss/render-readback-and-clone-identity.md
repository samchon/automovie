# OSS and literature behind render-perf's readback and clone-identity changes

| Source | What it gave | How adapted |
| --- | --- | --- |
| three.js 0.187.0 `WebGLRenderer.readRenderTargetPixelsAsync`, `utils.probeAsync` (local `node_modules`) | The PBO + `fenceSync` readback, and its costs: one buffer per call, a fixed 4 ms probe | Same GL sequence with a pooled buffer and an elapsed-scaled probe delay (`readDrawTargetPixels`, `waitDrawFence`) |
| [MDN, WebGL best practices](https://developer.mozilla.org/docs/Web/API/WebGL_API/WebGL_best_practices) | Non-blocking readback: fence, `flush`, then poll in a later task on a timer | Followed. Completion is observable only after returning to the event loop. |
| [MDN, `clientWaitSync`](https://developer.mozilla.org/docs/Web/API/WebGL2RenderingContext/clientWaitSync) | WebGL allows no blocking client wait, so polling is required | Timeout `0` per probe |
| three.js `Object3D.copy` (userData copied by JSON) and `SkeletonUtils.clone` (rebinds bones by carried name) | Identity that survives `clone()` must ride on carried data, not uuids | Parts stamped with their bind uuid in `userData` (`RECORDED_PART`) |

Searched without a usable result: the TF.js WebGL backend's fence polling. No source confirmed its implementation, so it is not cited.

`D:/github/samchon/*` (typia, nestia, ttsc, tgrid, compiler-knowledge-graph, prisma-markdown) has no WebGL, readback or scene-graph code that applies here.
