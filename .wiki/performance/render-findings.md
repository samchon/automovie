# Render performance findings (render-perf)

Verified causes in `packages/render/**` and `packages/viewer/**`, what was applied, and measurement state. Owner: `render-perf`.

## Measurement state

- No local baseline was taken. The user ordered verification in CI, not local benchmark loops (relayed 2026-12-09).
- The figures below are measured evidence quoted from issue bodies, not this campaign's runs.
- A campaign CI benchmark job is requested from `tests-ci` (dossier, Cross-owner requests). Record its baseline and delta here when it runs.

## F1. A cloned body loses its collision exclusions (#4981 part 1)

- Evidence: #4981 measured `one-step [f100..f139]` at `motion=82.71 ms/f (place=56.09 ms/f)`, 177 unpruned motion candidate pairs, almost all internal limb pairs of `*.reflected` actor clones.
- Cause, verified by reading: `readCollisionJointedBody` and the assembly readers resolve recorded parts by uuid. `Object3D.clone()` gives every part a new uuid, so a clone resolves no part, gets no exclusions, and every joint pair is checked in full. A unit test pinned this ("finds none of the parts in a clone").
- Applied: binding stamps each part's `userData[RECORDED_PART]` with its uuid. `recordedPartsByUuid` (formerly `assemblyPartsByUuid`) answers a uuid with the object that owns it, else with the object stamped with it. `clone()` and `ObjectLoader` carry userData, so clones and restored scenes resolve. Child-index paths were rejected: inserting a sibling would shift them.
- Expected effect: the clones' self-limb pairs are excluded like the original's, which removes the unpruned pairs and their motion seeks. Not yet measured: needs a production with reflected clones (bench-basketball).

## F2. Duplicated proxy placement (#4981 part 2)

- Verified: `createPersistentCollisionWorld.populateProxyGeometry` and `syncPersistentCollisionWorld.updateProxyGeometry` were byte-identical. They are now one `placePersistentProxyGeometry`.
- Verified by reading (2026-12-10): every dirty proxy's tree query reached `onOverlap` for each overlapping proxy, and each candidate that passed the group, exclusion and box tests compared two long part paths and built and hashed a joined string key, only to find the pair already cached in most frames. A pair whose proxies both moved was keyed twice per frame.
- Applied in 0358d282ff: `IPersistentBodyProxy.pairs` is a `Map` keyed by the other proxy's index, so an existing pair is found by one integer lookup before any string work (Bullet3 `btHashedOverlappingPairCache::findPair`, `d3afe76132fc`, `btOverlappingPairCache.cpp:102-125`). The path order and key are computed only on creation. Unmeasured.
- Remaining per-dirty-proxy work in `placePersistentProxyGeometry`: a `Matrix4` clone, `placeDisplayedBox` (eight corner vectors for a rotated part), the engine's `preparePhysicalShapeBounds` closure, a lazy-surface closure and a `WeakMap` entry. `observePersistentLayerCollisions` snapshots every proxy's `part` each frame for motion-span reuse, so `part` must stay a fresh immutable object per placement; lazy `part`/`surface` materialization would have to move that snapshot too. Also, `readings.readRigid` builds a topology-input record for every rigid proxy every frame, dirty or not, and again in placement.
- Measurement: `bench-basketball` is outside this repository. A `collision-sync` workload for `test/src/benchmarks/motion/run.cts` is requested from tests-ci (dossier, Cross-owner requests); record HEAD vs the commit here when it runs.

## F3. Readback allocates a GPU buffer per frame and polls on a fixed 4 ms timer (#4982)

- Verified in `three@0.187.0/src/renderers/WebGLRenderer.js:3245-3318`: `readRenderTargetPixelsAsync` calls `createBuffer` and `bufferData(STREAM_READ)` for each call (8 MB at 1920x1080 RGBA), then `deleteBuffer`. `utils.js:386` `probeAsync` re-probes every 4 ms.
- Verified in `readDrawResultParts`: the readback was awaited before the CPU assembled labels, legend and capture patterns.
- Applied:
  - `readDrawTargetPixels` reads into pooled `PIXEL_PACK_BUFFER`s that the downsampler owns. A pack buffer is reused across frames and replaced when the size changes. Overlapping readbacks take distinct buffers.
  - `waitDrawFence` probes from idle timer tasks. Each delay is 25 % of the time already waited, at least 1 ms, so a probe lands at most 25 % after completion with `O(log T)` probes, and no core spins. An earlier `MessageChannel` re-post loop was withdrawn on audit because it kept a core busy.
  - `downsampleDrawCanvas` queues the copy and fence synchronously. `readDrawResultParts` assembles metadata first and awaits the bytes last.
- Determinism: the bytes are those of the same `readPixels` from the same target, so output is unchanged. Unit-tested with a fake context: order, pooling, replacement on resize, disposal and failed-fence rejection.
- Not applied yet: the cross-frame ring that overlaps frame N's readback and upload with frame N+1's placement. Both ends of the per-frame protocol are render's: `drawSessionCall` issues one `page.evaluate` per frame and waits on it, and the page's `draw`/`drawToEndpoint` come from `installAutoMovieDraw`. The CLI's frame transport keeps each upload under its own transfer id until `take` or `discard`, so two frames may be in flight with no CLI change.

## F4. Capture sheets exceed the reader's visual-token cap (#3534)

- Verified by reading `planCaptureLayout`: a sheet was bounded only by `budget.longest`. The documented default (1280x720 stills, 50 cells) gave a 4x7 grid of 366x206 cells, a 1464x1568 sheet of 2.30 Mpx. That is within both 1568 px edges but over the Claude guide's 1,568-token cap (about 750 px per token, 1.18 Mpx), so the reader would downsize every cell under the promised size.
- Applied: `IAutoMovieCaptureBudget.pixels` (required), parsed from the request key `pixels` (default `CAPTURE_PLAN_DEFAULT_PIXELS = 1568 * 750`, refused below `smallest` squared), formatted and listed in `CAPTURE_PLAN_KEYS`, documented in `docs/capture-requests.md` and `docs/instrument.md`. The planner caps cells per sheet by area, keeps a group whole only when it fits both a row and the area, and shrinks a grid's cell only when empty cells push the area over.
- Result (unit-verified): the default becomes a 2x7 grid of the same 366x206 cells, 732x1568 = 1.15 Mpx, 4 sheets of 13. Cells keep their size and the sheet count grows.
- Suites run locally: `capture-layout`, `capture-host`, `capture/AutoMovieRenderCapture.test.ts`, viewer `internal/inspection`. All pass.
- Fixed on the way: commit `c4c324048f` broke the build with TS10454 (`new Promise<void>` in `waitDrawFence`). CI runs 48312713608 and 48312713732 show it as the only type error. It now returns `Promise<undefined>`. The shared type watch was stalled when that commit landed; later commits wait for a completed watch status.

## F5. #4994 skip `mountInspectorScene.test.ts` ("film observer's collision witness"), routed to render-perf

- Unskipped and run once (2026-12-09). It fails at frame 0, where the unit boxes touch (gap 0): coverage has only `["box-crossing","layer"]` (checked) and `motion` (excluded, `no-preceding-motion`), with no `["box-crossing","frame","block","slider"]` row.
- Probe: the drawn slider sits exactly at its centre (`sliderX - centre === 0`), so the motion is exact. The skip note's "motion it measures" is not the cause.
- The inspector runs in `viewer` mode, so `inspectFilmProduction` takes the non-persistent path (`inspection-identity/observeLayer`), not the persistent world this campaign changed. Its pair rows come only from `AutoMovieEngineCollision.measureSceneCollision` findings (`engine`), which return nothing for an exactly touching pair.
- Open decision for the engine owner: whether exact contact is a finding (a checked contact) or nothing. The test expects a checked pair row at contact. Cross-owner request filed to `motion-core`. The skip stays until that is decided.

## F6. #3542 depth & pose presets (implemented, CI verification pending)

Verified by reading:
- Previously `depth` shaded only `clamp(1 - viewZ / DEPTH_NORMALIZATION_RANGE, 0, 1)` (`{ kind: "linear", rangeMetres }`) and `pose` drew only `{ kind: "bone-segments" }`.

Implemented:
1. **Depth preset (`depth=linear|relative`, default `linear`).** Added `AutoMovieInspectionDepthPreset`, `IAutoMovieControlRecordDepthRelativeInverse` (`{ pass: "depth", kind: "relative-inverse", near: "bright" }`), `makeInverseDepthMaterial`, `applyInverseDepthMode`, and `drawRelativeDepthPass` (float target with `EXT_color_buffer_float`, 2x2 min/max mip chain over covered `.rg` channels, full-screen normalization pass).
2. **COCO-18 pose (`pose=coco18|bone-segments`, default `coco18`).** Added `AutoMovieInspectionPosePreset`, `IAutoMovieControlRecordPoseCoco18` (`{ pass: "pose", kind: "coco18", face: true, hands: true }`), `collectPoseCoco18Skeletons`, `derivePoseCoco18Pose` (COCO-18 body + 21-point hands), and `drawPoseCoco18Pass` (DWPose BODY_18 palette, 4 px ellipse sticks, 4 px keypoint circles, 2 px hand edges). Wired through `AutoMovieRenderInspection.prepareShadeDraw`, `drawCallParts`, `installDraw`, `mountInspectorScene`, `AutoMovieRenderDrawSession.frame`, `renderDrawnVideo`, `createControlChannelWriter`, `finishControlChannels`, and `controlConvention`.
3. **Docs & request keys.** `INSPECTION_KEYS`, `parseInspectionRequest`, `formatInspectionRequest`, `packages/render/README.md`, and `packages/render/docs/capture-requests.md` updated to document `depth` and `pose`.

State on 2026-12-10 02:02 +09:00:
- Item 3 initial table landed in `8f45cca2cd` (Refs #3542).
- Items 1–2 and updated docs/tests landed in checkpoint `cec535afb5`, followed by close-out commit `b08276c4a0` (Refs #3542), which fixed all 6 CI `test-build` (run 48353118499) errors in `packages/render` and `packages/viewer`, fixed the multi-level `.rg` reduction bug in `drawRelativeDepthPass.ts`, fixed the buffer-grow ordering bug in `drawPoseCoco18Pass.ts`, and added `depth`/`pose` key samples to `AutoMovieRenderCapture.test.ts`.
- Verification state: targeted `@automovie/render` unit suites (`derivePoseCoco18Pose.test.ts`, `drawPoseCoco18Pass.test.ts`, `drawRelativeDepthPass.test.ts`, `parseInspectionRequest.test.ts`, `controlConvention.test.ts`, `AutoMovieRenderCapture.test.ts`) passed locally (6/6 files, 32/32 tests). Local `@automovie/viewer` vitest run was aborted per close-out user order; full `ttsc` type-check, build, viewer tests, and GPU/WebGL pixel verification are unverified locally and delegated to CI.

## F7. Two render instances per production (#5026, from scaffold-cli's evidence)

- Cause, as scaffold-cli measured: `render` and `viewer` published `import: ./lib/index.mjs` beside `default: ./lib/index.js`. A production's `import` and a CommonJS consumer's `require` (the CLI's `loadProductionDependency`, CommonJS SDK packages) loaded both builds, each with its own three. The CLI prints `[THREE_CJS_DEPRECATED]`.
- Applied in `74670dcd0a`: `default: ./lib/index.mjs` for both packages, which `require(esm)` loads on Node >=22.23.2. Neither source tree has top-level await.
- Unverified locally: packaging applies only to packed output. CI's e2e production build and `campaign-cli-startup` are the check; scaffold-cli records the startup delta.
- Open: `recovery`'s ES build is #5058; render-perf granted tests-ci the manifest edit, which lands with the lockfile.
