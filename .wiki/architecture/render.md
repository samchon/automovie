# Render architecture: the per-frame draw path (render-perf)

How one captured frame is drawn, in order, with the owning files under `packages/render/src/internal/draw-session/`.

1. The host calls the page's draw global once per pass (`drawSessionFrame` → `drawSessionCall`). Each pass is one `page.evaluate`. Raw RGBA goes over a loopback HTTP POST when the host provides a frame transport (`drawCallToEndpoint`), otherwise Base64 over CDP (`drawCall`).
2. `drawCallParts` sizes the raster (beauty is 2x2 supersampled, `SUPERSAMPLE`), resolves the camera, and places the second through `inspectDrawPlacement`. Placement is kept between passes at the same second when the subject counts its seeks (`createDrawPlacement(reusesPlacement)`).
3. Diagnostics, when requested, run `inspection.observe`, which reaches `production-admission/inspectFilmProduction`. That runs the persistent collision world (`collision-inspection/createPersistentCollisionWorld`, `syncPersistentCollisionWorld`, `placePersistentProxyGeometry`) and the motion sweep. This is the heaviest CPU stage measured (#4981).
4. Film compositing draws the picture (`film-compositing/*`).
5. `readDrawResultParts` queues the GPU filter and pooled PBO readback (`downsampleDrawCanvas`, `readDrawTargetPixels`), assembles labels, legend and patterns on the CPU, then awaits the bytes (`waitDrawFence`).

Recorded collision parts (jointed bodies and rigid assemblies) are found through the `JOINTED_BINDINGS`/`ASSEMBLY_BINDINGS` WeakMaps first, then by uuid or the bind uuid stamped in `userData[RECORDED_PART]` (`recordedPartsByUuid`), so clones keep their exclusions.
