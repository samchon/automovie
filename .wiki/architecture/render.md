# Render architecture: the per-frame draw path (render-perf)

How one captured frame is drawn, in order, with the owning files under `packages/render/src/internal/draw-session/`.

1. The host calls the page's draw global once per pass (`drawSessionFrame` → `drawSessionCall`). Each pass is one `page.evaluate`. Raw RGBA goes over a loopback HTTP POST when the host provides a frame transport (`drawCallToEndpoint`), otherwise Base64 over CDP (`drawCall`).
2. `drawCallParts` sizes the raster (beauty is 2x2 supersampled, `SUPERSAMPLE`), resolves the camera, and places the second through `inspectDrawPlacement`. Placement is kept between passes at the same second when the subject counts its seeks (`createDrawPlacement(reusesPlacement)`).
3. Diagnostics, when requested, run `inspection.observe`, which reaches `production-admission/inspectFilmProduction`. That runs the persistent collision world (`collision-inspection/createPersistentCollisionWorld`, `syncPersistentCollisionWorld`, `placePersistentProxyGeometry`) and the motion sweep. This is the heaviest CPU stage measured (#4981).
4. Film compositing draws the picture (`film-compositing/*`).
5. `readDrawResultParts` queues the GPU filter and pooled PBO readback (`downsampleDrawCanvas`, `readDrawTargetPixels`), assembles labels, legend and patterns on the CPU, then awaits the bytes (`waitDrawFence`).

Recorded collision parts (jointed bodies and rigid assemblies) are found through the `JOINTED_BINDINGS`/`ASSEMBLY_BINDINGS` WeakMaps first, then by uuid or the bind uuid stamped in `userData[RECORDED_PART]` (`recordedPartsByUuid`), so clones keep their exclusions.

## Shot effects and water (#5027, b861043771)

A film declares each shot's compiled effects, fluid domains, water features and material library in `IAutoMovieRenderFilmProduction.shotEffects`. `selectFilmSubject` wraps the mounted subject after its soft props (`production-scheduling/bindFilmShotEffects` → `draw-session/bindDrawSceneShotEffects`):

- At mount, `shot-effects/buildSceneShotEffects` builds every effect billboard (`buildInstancedEffect`) and every water surface and spray (`mountWaterFeature`, through `AutoMovieEngineFluid.prepareLowerWaterFeature`) once, hidden, under one `shot-effects` group.
- After each placement it samples the placed shot's at its shot-local second through the film camera and hides the others. `seekShot` names the shot and second; `seek` and `place` take the playback entry on screen (`playbackEntryAt`, `playbackEntryTime`), or every declared shot at the film second without playback.
- The engine replay keeps its last step, so playing forward advances only new steps. Reads of one solver step share one state and surface, and the mesh is not uploaded again.
- The group carries the collision record `{ kind: "intangible" }` (`bindCollisionIntangible`). `collectCollisionParts` and `createPersistentCollisionWorld` skip the subtree, so billboards and water raise no collision part and do not push a frame off the persistent broadphase.
