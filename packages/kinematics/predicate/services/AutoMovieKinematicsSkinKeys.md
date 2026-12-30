# src/services/AutoMovieKinematicsSkinKeys.ts#AutoMovieKinematicsSkinKeys.choose

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Selects and solves minimal skin deformation keyframes (`IAutoMovieSkinTrack[]`) over an interval for one body's model skins via `src/internal/skin-keys/chooseSkinKeys.ts`. Contains no motion-, action-, character-, or rig-specific branches. Delegates model skin preparation, error metrics, frame step, and key selection to `@automovie/geometry` (`AutoMovieGeometrySkinKeys`, `AutoMovieGeometryMotionKeys.select`, `AutoMovieGeometryMotionSampling.FRAME_STEP`) and rig following to `prepareDrawnRig`; `src/services/AutoMovieKinematicsSkinKeys.test.ts` verifies link-renaming invariance, shared posing across multiple skins, constant-fold single-pose shortcut (`one pose serves a constant fold over %i seconds per piece`), sub-frame fold detection, multi-interval boundary parity, already-cut motion fast path, and two structurally unrelated rigs (`foldTube` and `base-beam`/`tip-beam`/`beam-part`). Earlier Kinematics checks passed across 935/935 files and 6,391/6,391 tests. Local results included 6/6 selected passed.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Demand: reviewed and applied. Exits immediately on invalid body index or missing rig/skins, skips `cutSkinMotion` via `isAlreadyCut(whole, number, interval)` when the caller supplies an already-cut single-body motion (`AutoMovieKinematicsSkinKeys.test.ts` verifies `sliceTimesMapCalls === 0` and exact parity with full-motion `choose`, previously passed), collapses constant folds to `count = 1` with `poses.size === 1`, filters out empty tracks, and restricts key-selection coordinates (`leading`, `following`) to joints that affect each skin's folds (`listSkinFolds`).
- Direct calculation: reviewed and applied. Reads compiled cubic curves directly and caches each evaluated pose in `pictures` `Map` inside `readPictures` so multiple skins on the same body pose the rig at most once per sample (`poses the rig once for two skins that follow it`).
- Solving: reviewed and applied. Invokes `skin.solve(posed)` only at keyframes selected adaptively by `AutoMovieGeometryMotionKeys.select` rather than solving every frame, with zero dynamic simulation.
- Decomposition: reviewed and applied. Splits intervals at discontinuities (`cutSkinSteps`) so smooth spans are selected independently while preserving exact shared endpoint surfaces across adjacent caller intervals (`gives two intervals one surface at the end that they share`).
- Bounds: reviewed and applied. Caps per-vertex linear-blend error at `Math.min(sizeOf(mesh.positions) * SIZE_SHARE, lever * LEVER_SHARE)` (`LEVER_SHARE = 1/50`).
- Simplification: reviewed and applied. `src/internal/skin-keys/chooseSkinKeys.ts` precomputes `activeCurves` once per call (skipping inanimate coordinates in `valuesAt`), computes `sizeOf(positions)` in a 3-stride scalar loop, fills `new Float64Array(leading.length + following.length)` directly in plain loops, and skips `cutSkinMotion` on already-cut motions via `isAlreadyCut` (`sliceTimesMapCalls === 0`, previously passed).
- Approximation: reviewed and applied. Adaptive linear keyframe blending is bounded by `AutoMovieGeometrySkinKeys.prepareMiss` against `limits` on poses sampled at `@automovie/geometry` `FRAME_STEP` split at every motion knot/discontinuity (`cutSkinSteps`), verifying sub-frame fold detection and boundary parity across `foldTube` and `beam-part`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Accepts caller-prepared `props.prepared` (`AutoMovieGeometrySkinKeys.prepareModel`, threaded from `packages/compiler/src/internal/staging-skins/recordSkins.ts:191`) and already-cut motions (`isAlreadyCut`, `sliceTimesMapCalls === 0`), shares `pictures` poses across all skins of one body, uses no global caches or `WeakMap`, and requires zero playback solves. Threading `IDrawnRig` into `prepared` was reviewed and rejected because `recordSkins.ts` memoizes the compiled skin record per `(cutMotion, model)` and calls `choose` once per cache miss (`AutoMovieKinematicsSkinKeys.test.ts` previously passed `6/6`; the full suite previously passed).

- satisfied: true

# src/services/AutoMovieKinematicsSkinKeys.ts#AutoMovieKinematicsSkinKeys.cut

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Slices an `IAutoMovieStagedMotion` down to the single body's coordinate curves and existence spans over `interval` (with origin root placement) so callers can hash/compare skin-relevant inputs across edits via `src/internal/skin-keys/cutSkinMotion.ts`. Contains no motion-, action-, character-, or rig-specific branches. Delegates curve slicing to `cutCurve` and constant root curves to `holdValue`; verified in `src/services/AutoMovieKinematicsSkinKeys.test.ts` (earlier results across 935/935 Kinematics files, 6,391/6,391 tests, with a separate selection of 6/6 selected passed).

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Demand: reviewed and applied. Drops all unrelated bodies, relations, events, instants, loose parts, and root motion (since rigid root translation/rotation does not deform skins), slicing only active coordinate curves of `body` (`AutoMovieKinematicsSkinKeys.test.ts` 2-body Proxy verifies `otherBodyReads === 0` and `unusedCurveReads === 0`, previously passed).
- Direct calculation: reviewed and applied. Slices curves algebraically via `cutCurve` and clips `exists` spans directly with zero solving or simulation.
- Solving: reviewed and not applicable. Zero solves or simulations run inside `cut`.
- Decomposition: reviewed and applied. Isolates skin-driving coordinate trajectories from world placement and other bodies so edits elsewhere leave the cut motion identical.
- Bounds: reviewed and not applicable. Exact curve and interval slicing.
- Simplification: reviewed and applied. `src/internal/skin-keys/cutSkinMotion.ts` deduplicates shared curve indices via a call-local `indices` `Map` so two coordinates sharing a curve index cut it once (`AutoMovieKinematicsSkinKeys.test.ts` verifies shared-curve index deduplication, previously passed).
- Approximation: reviewed and not applicable. Exact polynomial slicing.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Reuses `cutCurve` and `holdValue` with per-call curve-index deduplication (`indices` `Map`) and no global caches or `WeakMap`, specifically enabling callers to detect edit-invariance for skin tracks with zero playback solves (`AutoMovieKinematicsSkinKeys.test.ts` verifies `otherBodyReads === 0`, `unusedCurveReads === 0`, and shared-curve index deduplication, previously passed; the full suite previously passed).

- satisfied: true

# src/services/AutoMovieKinematicsSkinKeys.ts#AutoMovieKinematicsSkinKeys.follow

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Builds an `IDrawnRig` adapter mapping a staged body's `IAutoMovieResolvedRig` coordinates and poses onto a model's `IAutoMovieSkinRig` via `src/internal/skin-keys/prepareDrawnRig.ts`. Contains no motion-, action-, character-, or rig-specific branches. Delegates rig posing, whole-rig expansion, and follower binding to `@automovie/geometry` (`AutoMovieGeometryRigPoseOperations.{prepareRigPoser,prepareWholeRig,prepareRigFollowing}`) and forward kinematics to `sweepTree`; verified across unrelated rigs (`foldTube` and an unrelated multi-branch rig with mismatched model rest poses `15 deg`, `-25 deg` vs `0 deg` across scales `0.1` and `10`) in `src/services/AutoMovieKinematicsSkinKeys.test.ts` (earlier results across 935/935 Kinematics files, 6,391/6,391 tests, with a separate selection of 6/6 selected passed).

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Demand: reviewed and applied. Prepares `poser`, `whole`, `rest`, `lead`, and `carriers` once so every subsequent `pose(values)` or `follow(posed)` call runs only forward mapping without re-resolving link or coordinate names (`AutoMovieKinematicsSkinKeys.test.ts`, previously passed `6/6`).
- Direct calculation: reviewed and applied. Maps matching link/coordinate names once and evaluates rest frames via a single `sweepTree` call with zero optimization or simulation.
- Solving: reviewed and not applicable. Zero solves or simulations run inside `follow`.
- Decomposition: reviewed and applied. Separates one-time rig alignment (`prepareDrawnRig`) from per-sample posing (`pose`, `follow`).
- Bounds: reviewed and not applicable. Exact forward-kinematic alignment.
- Simplification: reviewed and applied. `src/internal/skin-keys/prepareDrawnRig.ts` indexes skin `coordinates` once by `(of, axis)` in a nested `Map` instead of `O(stagedCoords * skinCoords)` `coordinates.findIndex` (`AutoMovieKinematicsSkinKeys.test.ts` multi-branch rig across scales `0.1`/`10` + edit/restore parity previously passed).
- Approximation: reviewed and not applicable. Exact forward-kinematic transfer.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Prepares `poser`, `whole`, `rest`, `lead`, and `carriers` once with indexed coordinate lookup for repeated `pose`/`follow` evaluations with zero playback solves and no global caches or `WeakMap`, preserving exact edit/restore parity across unrelated multi-branch rigs (`AutoMovieKinematicsSkinKeys.test.ts` previously passed `6/6`; the full suite previously passed).

- satisfied: true
