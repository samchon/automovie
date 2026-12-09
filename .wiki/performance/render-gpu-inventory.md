# GPU inventory (render-perf, user order 8)

Every product computation checked for GPU execution. Status: **on GPU** (already runs there), **applied** (moved or improved this campaign), **rejected** (with reason) or **open** (needs measurement or another owner). Determinism is a product contract: a GPU path must keep reproducible bytes or stay display-only.

| # | Computation | Where | Status | Reason or evidence |
| --- | --- | --- | --- | --- |
| 1 | Supersample 2x2 area filter, Y flip, straight-alpha conversion of drawn frames | `draw-session/downsampleDrawCanvas` | on GPU | Exact integer GLSL3 shader, bit-equal to CPU `packDrawPixels` |
| 2 | Frame readback transport | `draw-session/readDrawTargetPixels`, `waitDrawFence` | applied | Pooled PBO, idle elapsed-scaled fence probe, overlapped with metadata ([findings F3](render-findings.md)) |
| 3 | Cross-frame readback/upload pipelining | draw host protocol | open | Render's own: its draw loop issues frame N+1 before collecting N; the CLI's transport already keeps concurrent transfers apart (#4982) |
| 4 | Formation crowd animation | `formation-instancing/bakeFormationCycle` | on GPU | Float texture of part transforms, sampled per instance in the vertex shader |
| 5 | Individually performed actors | `instanced-polygon/*` (#4776, closed) | on GPU | Prepared tracks in data textures, nlerp in the vertex shader |
| 6 | Skinning | `scene/AutoMovieRenderDualQuaternionSkinning`, `skeletal-pose` | on GPU | Shader skinning for display; CPU skinning only on demand for collision and raycast |
| 7 | Film passes: depth, normal, mask, pose overlays, response, indirect, glare, occlusion | `film-compositing/*`, `render-modes/*` | on GPU | Render passes and shaders |
| 8 | Collision inspection: broadphase, narrowphase, CCD | `collision-inspection/*` | rejected | Admission verdicts must be bit-exact. WebGL guarantees no IEEE float semantics across drivers, and each frame would pay a readback. About 1,000 proxies per frame suit a CPU dynamic AABB tree, as Bullet and Jolt do. |
| 9 | Skinned collision envelopes | `PosedSkinnedMesh.readBoundingSphere` | rejected | Already a joint-sphere bound, O(joints), with vertex work only on fallback |
| 10 | PNG encoding, CRC, zlib of stills | `raster-processing/encodeRasterPng` | rejected | Deflate is serial; video already streams raw frames to FFmpeg |
| 11 | Raster hashing and comparison | `raster-processing/hashRasterImage`, `compareRasters` | rejected | Verification must read the CPU bytes that ship |
| 12 | Contact-sheet assembly and label stamping | `raster-processing/createRasterSheet`, `addRasterSheetFrame`, `stampRasterLabel` | open | Per-pixel CPU copies. Unmeasured; a GPU blit is possible only where the page, not the node host, assembles the sheet |
| 13 | Motion evaluation, IK, laws | `engine`, `motions` (`motion-core`) | rejected for authoring | Preparation runs in Node during authoring, bake and CI, where no GPU exists (Node 22 has no WebGPU; CI runners have none). Prepared motion must be reproducible bit for bit. Display-side sampling is on GPU (rows 4, 5). |

## Requests from motion-core (2026-12-09), decided 2026-12-10

| Request | Decision | Reason |
| --- | --- | --- |
| Evaluate each prepared track's segment by its closed form in the instanced shader | already met | The vertex shader evaluates every track from the packed rows (linear translation, shortest-arc nlerp). The CPU evaluates only `buildInstancedPolygonActors.selectPage`, one frame index per drawn frame, and the reference evaluator `AutoMovieRenderHumanPolygon.evaluateTrackPose` for inspection and tests. |
| Move capture-time capsule pair distances of `collision-inspection` to a GPU pass | rejected | Row 8: collision verdicts are admission evidence that must be bit-identical between Node hosts and the browser, and WebGL2 has no compute stage and no IEEE-754 guarantee across drivers. |
