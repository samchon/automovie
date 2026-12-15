# Engine, rendering and consumer cost candidates

Use the [workspace run](https://github.com/samchon/automovie/actions/runs/49102592244/job/151043896162) and [website run](https://github.com/samchon/automovie/actions/runs/49102592263/job/151043896373) at `e004e08984` to choose reproductions. The [previous workspace run](https://github.com/samchon/automovie/actions/runs/49071142384) and [previous website run](https://github.com/samchon/automovie/actions/runs/49071142337) used `111fc6f930`. Both runs failed in both workflows. Compare work counts on the same inputs before interpreting a time difference under shared CI load.

Start with the support descent, then sample clients that repeatedly rebuild the same data. A long passing test can measure a single slow preparation, a large batch, an independent oracle or the host. The following probes distinguish these cases.

## Checkpoint at 6e5eef9ea8

The [revised plan](engine-cost-plan.md) prioritizes direct contact landmarks, curve evaluation and the remaining support solver. The inventory below preserves the original CI and local measurements for comparison. The later [complete profile](https://github.com/samchon/automovie/actions/runs/49112399601) at `b8e97626e7` found 396 timed takes, 396 refusals, 21 deadlines and 224 missing inputs. Preparation took 95.63% of the three summed stages on the timed subset. It does not identify the cause of any individual deadline.

I reran the source counters on Node at `6e5eef9ea8` on December 13, 2026 from 22:30:12 to 22:32:35 KST. Each probe compiled existing TypeScript in memory. The results below count actual function calls in small deterministic fixtures. They are independent of the CI wall times.

| Question | Reproduction | Observation |
| --- | --- | --- |
| Can the two hands acquire one common target directly? | Use the [mutual goal fixture](../../packages/engine/src/composition/AutoMovieEngineCompositionPose.test.ts#L136) with shoulder heights 1.5 m, equal comfortable reach 0.6 m, limits 0.8 m and gaps 1, 1.5 and 1.8 m. Count calls to bracketedCrossing and its scalar function with no height preference and at height 1.3 m. | Both feasible gaps gave the horizontal midpoints 0.5 and 0.75 m without a search in either mode. Both 1.8 m gaps were refused. Only the height-constrained refusal ran a search, evaluating 52 values to describe the feasible range. This diagnostic cost is distinct from finding the successful target. |
| Does one late query replay earlier poses? | Adapt the [stick figure test](../../packages/engine/src/composition/AutoMovieEngineCompositionPose.test.ts#L190) to the window [2.5, 3.5) and a target moving at −0.1 m/s along Z. Request 3, 3.125, 2.75, 3 and 4 seconds. Count performer, target, support, fit binding and fit invocation. | In both modes the performer received exactly those five requests. Track read the target at the four active times and returned Z coordinates −0.55, −0.5625, −0.525 and −0.55 m. Freeze read only 2.5 and returned −0.5 m. Each mode bound one fit and ran it four times. All results succeeded and repeated 3-second outputs matched exactly. The callbacks were independent, so this test does not exclude cycles in other client graphs. |
| What grows with key count? | At N = 61, 601, 6,001 and 60,001 keys use times 6 × (i / (N − 1))^1.1 and linear easing. Count clock accesses in [segment lookup](../../packages/engine/src/internal/keyframes/keyframeSearch/prepareSegment.ts) separately from callbacks in [motion reading](../../packages/engine/src/internal/keyframes/motion-sampling/prepareReadMotion.ts). | A cold request at 3 seconds read 6, 9, 12 and 16 key times respectively. Reusing the correct segment hint took two each. Preparation bound N − 1 segments. The actual read evaluated one interior and zero exact keys, returning 3 each time. No preceding frame was evaluated. |
| Does a known target make preparation cheap? | Run projected digit descent from zero on independent coordinates with alternating targets +12 and −8, limits ±30, resolution 0.01 and primary residual x minus target. Compare missing columns with a supplied identity Jacobian. | At 2, 8, 16 and 32 variables the solver read residuals 15, 51, 99 and 195 times numerically and three times analytically. Both gave maximum coordinate error below 0.000004. The latter still made 99 projections at 32 variables. Direct assignment would solve this artificial fixture exactly. Real support constraints can couple bones. |
| Are locked variables excluded from the dense solve? | In the same 32-variable system fix 0, 16 and 30 coordinates to zero with matching zero target and derivative. Count columns passed to [gram](../../packages/engine/src/internal/kinematics/digit-fit/gram.ts) and check mirrored entries. | Each case built three 32 × 32 matrices. Exactly 0, 16 or 30 columns were zero and the two halves matched. [Descent](../../packages/engine/src/internal/kinematics/digit-fit/prepareDescendDigitTasks.ts#L121) retains zero-gradient coordinates. A zero gradient alone does not imply a zero column. |

### Status of the earlier candidates

- Beat snapshot binding now takes 120 segment preparations total over the original 60 reads, all on the first read. Baked indexing takes four searches total. [Translation-only preparation](../../packages/engine/src/internal/beat-snapshot/prepareRootTranslation.ts) avoids building root rotations for velocity. The counter does not quantify that separate saving.
- The soft pair now starts once and advances 60 times for steps 1 through 60. Repeating 60 costs zero advances. Seeking back to 20 restarts once and adds 20, then returning to 60 adds 40. All positions matched the independent forward integration. This is stateful replay with a fast forward path. Native stored trajectories are separate.
- Lighting still binds 60 clips in 60 reads. The fluid fixture still takes 55 advances versus ten with the prepared stream. Completed body reads bind one curve versus 60 through the live cache. The two-variable descent and coincident projection counts below also reproduced. Prioritize a change only after confirming a repeated consumer.
- [The animal comparison](../../gallery/src/takes/package/TakeCompute.test.ts#L27) now prepares one track and reads both subjects from one frame. [Snapshot](../../website/build/catalogue/checkSnapshotCamera.ts) shares grip distances. The tourist and office checks still create readers inside sampling. These are checks. The regular website player uses a prepared track.
- [Object coupling](../../packages/engine/src/internal/shot-coupling/coupleObjects.ts) checks cycles, prepares parent poses by identity and orders parents before children. [Attachment compilation](../../packages/engine/src/internal/shot-coupling/compileAttach.ts) still emits both endpoints and the complete requested grid. A static parent reuses its rest bone. Count grid points and consumers separately before reducing any output density.

## Repeated work confirmed in source and by counters

I ran the seven probes together on 2026-12-13 at 21:38:31–21:38:41 KST on Node 24.18.0 at `151f8acecb`. I loaded the TypeScript sources in memory, counted calls and checked outputs. The measured paths were unchanged from `e004e08984`. Counts below describe the fixtures. They do not measure the contribution to a website timeout.

| Path and stage | Reproduction and result | Next comparison |
| --- | --- | --- |
| Support descent during preparation. [Jacobian](../../packages/engine/src/internal/kinematics/digit-fit/prepareJacobian.ts) and [descent](../../packages/engine/src/internal/kinematics/digit-fit/prepareDescendDigitTasks.ts) | In the [two-variable fixture](../../packages/engine/src/internal/digit-reach/prepareFitDigitDescent.test.ts), supplying zero, one and two analytic columns took 15, 9 and 3 residual reads. The answers differed by less than 2e-15. With three variables at [0, 1, 2], projection fixing the first to zero, a step of 0.01 and both other columns supplied, the missing derivative consumed two identical projected reads and gave zero. | Count missing columns, coincident projections, accepted steps and damping retries at each support change. For a pure residual, omit an identical pair only when the full projected vectors coincide. Compare analytic columns against independent feasible differences at joint limits. A coupled projection can move other coordinates. |
| Repeated root preparation in [beat snapshots](../../packages/engine/src/internal/beat-snapshot/resolveBeatSnapshot.ts) | Read one prepared snapshot at k/60 for k = 1…60. One actor on a one-second linear clip with 61 keys moving at 1 m/s produced 3,660 calls to [prepareEasedSegment](../../packages/engine/src/internal/keyframes/motion-sampling/prepareEasedSegment.ts). The first read bound 120 segments. The pose reader bound 60 once. [velocityOver](../../packages/engine/src/internal/beat-snapshot/velocityOver.ts) bound 60 root segments on every nonempty velocity window through [prepareRootVelocityOfWorldRootAt](https://github.com/samchon/automovie/blob/151f8acecb/packages/engine/src/internal/beat-snapshot/prepareRootVelocityOfWorldRootAt.ts). All 60 velocities matched. | Bind each clip's root reader once per node and loop policy. Compare repeat seams, mirror reversals and clamped endpoints. [Shot continuity](../../packages/engine/src/film/AutoMovieEngineShotContract.ts) samples opening and closing only. The 60-read stress case measures the reusable API, not the normal cost of a shot. |
| Baked actor [channel binding](../../packages/engine/src/internal/beat-snapshot/actorAt.ts) | For a baked node with translation, rotation and scale channels, 60 reads called `keys.indexOf` 240 times. [Transform](../../packages/engine/src/internal/film-shared/prepareBakedTransform.ts) scans three times and [velocity](../../packages/engine/src/internal/beat-snapshot/prepareBakedVelocity.ts) once per baked actor per read. | Bind indices when the channel order becomes known. Share translation lookup, preserve missing channels and measure increasing node counts. |
| [Shot lighting](../../packages/engine/src/internal/scene-graph/resolve/resolveShotLighting.ts) | Sixty reads at k/60 for k = 0…59 on the same point light and linear intensity clip (2 to 6 over two seconds) invoked `prepareSampleClip` 60 times. Every intensity matched. [applySceneLightMotion](../../packages/render/src/internal/skeletal-pose/applySceneLightMotion.ts) calls this resolver with the current lights and clips. | Offer a prepared reader for a stable scene and clip set. Preserve the one-shot API for changed clips and rebind on replacement. Verify absent tracks restore staged values. No repeated call from the stock website player was established. |
| [Soft-body absolute reads](../../packages/engine/src/internal/soft-body-solver/prepareSampleSoftBody.ts) | Read the [pair fixture](../../packages/engine/src/internal/soft-body-solver/prepareSampleSoftBody.test.ts) at steps 1…60. [prepareSimulateSoftBodyCore](../../packages/engine/src/internal/soft-body-solver/prepareSimulateSoftBodyCore.ts) began 60 runs and advanced 1,830 times. A single integrator advanced 60 times and reproduced every position array exactly. At N successive steps the absolute path advances N(N+1)/2 times. | Use one forward integration for a requested range. Compare stored keys or bounded checkpoints for shuffled reads. [Dynamic furnishings](../../packages/engine/src/internal/soft-furnishing/prepareLowerSoftFurnishing.ts) also call the absolute path. Rest mode holds the result. [Gallery textiles](../../gallery/src/takes/package/prepareTakeTextiles.ts) read the performance's stored positions, so this counter does not explain their cost. |
| [Fluid absolute reads](../../packages/engine/src/internal/fluid-solver/sampleFluidDomain.ts) | Read the [one-cell lake](../../packages/engine/src/internal/fluid-solver/sampleFluidDomain.test.ts) at steps 1…10. [simulateFluidDomain](../../packages/engine/src/internal/fluid-solver/simulateFluidDomain.ts) re-created the replay on each request, advancing 55 ticks. A single [prepared replay](../../packages/engine/src/internal/fluid-solver/prepareFluidDomainReplay.ts) advanced 10 ticks with identical states. | Prefer the prepared reader for streams. [Water features](../../packages/engine/src/internal/fluid-features/prepareLowerWaterFeature.ts) already use it. Backward seeks still restart. Compare checkpoint memory against seek frequency. |
| [Physical playback curves](../../packages/engine/src/physics/AutoMovieEnginePhysicsCache.ts) | A completed one-body cache with one translating segment, two frames at 1 Hz and 60 distinct reads inside the interval bound 60 segment curves through `at` and one through `prepareCompletedBodyAt`. All body records matched. | Use the completed reader for repeated queries of one immutable body. The live cache can still receive records. The completed reader rebinds on each interval change. Count interval changes before allocating a curve table. |

## Where a table can still cost too much

| Candidate | What the implementation does | Decision experiment |
| --- | --- | --- |
| [Airborne rotation](../../packages/engine/src/internal/motion-airborne-rotation/airborneRotationPrepareTabulated.ts) | Preparation poses the body on a time grid, refines by turn, reduces each inertia tensor, estimates momentum and slopes, then tests the Hermite controls. Nine doubles each for values and slopes cost 144 bytes per knot before the times, posed bodies and interval functions. [Each read](../../packages/engine/src/internal/motion-airborne-rotation/prepareTableSegment.ts) blends nine scalars and [factors the interpolated tensor](../../packages/engine/src/internal/airborne-motion/prepareAirborneOwnedInstant.ts). The tensor is live. | Compare direct event curves against uniform tables and error-controlled subdivision on a held pose, tuck and turn. Record knot counts, peak bytes, number of factorings and orientation error at unseen times. Preserve positive inertia and continuity at landing. |
| [Relational pose](../../packages/engine/src/composition/AutoMovieEngineCompositionPose.ts) | Between lines 316 and 397, the active reader samples the performing pose and support, conditionally rebinds the whole-body fit on support identity changes and calls the fit every active read. Freezing the goal fixes only its point. | Count transitions in support identity and bound values separately. Compare event poses and interpolated interior samples against live target changes. Keep a live correction where interpolation creates visible hand or foot separation. |
| [Contact correction](../../packages/engine/src/internal/motion-retargeting/prepareCorrectFrame.ts) | Each displaced pin opens a workspace and [fits its chain](../../packages/engine/src/internal/motion-chain/prepareSolveChainFit.ts), then resolves the changed pose again. Already satisfied pins skip the fit. This edits retargeted keys during preparation. | Measure displaced pins, fallbacks and changes of branch. Reuse rig constants and compare neighboring seeds before a full search. Pin positions and the current pose can change within one key. |
| [Quadruped pose](../../packages/archetypes/src/internal/quadruped-placement/prepareQuadrupedRidePose.ts) | The forelimb height trial evaluates fits for each selected limb. The [ride](../../packages/archetypes/src/internal/quadruped-placement/rideQuadruped.ts) delays the limb pose until a contact or model needs it. | Count actual fits per distinct requested second and separate model creation, limb work and collision geometry. Compare a stride curve with contact keys at lift, plant and support changes. Include changes of terrain, direction and gait. |
| [Film marks](../../packages/render/src/internal/production-admission/prepareMarkFilmProduction.ts) | The initial scan found selector binding in each [placement](../../packages/render/src/internal/draw-session/placeDrawPlacementSecond.ts). The uncommitted reader observed at 21:39 KST reuses matching patterns and factory identity. Fixed contact histories bind once. Callback histories can change on every placement. | Recheck the capture owner's final revision with mark filters changed and repeated, mutable histories and independent finding callbacks. Keep live history reads. |
| [Office check](../../gallery/src/checks/checkEverydayScenes.ts) and [camera check](../../gallery/src/checks/checkTourists.ts) | The office check calls [SceneTrack.sample](../../gallery/src/scenes/SceneTrack.ts) four times including second zero twice, rebinding groups to read one switch face. The camera check builds shape-pair distance readers inside three sampled marks. [ScenePlayer](../../website/src/scenes/package/ScenePlayer.ts) binds the track once. | Reuse one prepared track and a selected component. Confirm fixed shape identity before moving pair construction. Measure these as scene checks, separate from player work. |

The [player update](../../packages/render/src/internal/skeletal-pose/updatePlayer.ts) uses the prepared clip and cursor. [Native key reading](../../packages/engine/src/internal/keyframes/motion-sampling/prepareReadMotion.ts) binds intervals outside the returned time function. The first read of an unused [snapshot](../../packages/engine/src/internal/beat-snapshot/resolveBeatSnapshot.ts) can bind the pose and object sequence once. None of these cases explains the repeated root bindings above.

### Source comparisons

[ozz-animation 0.17.0](https://github.com/guillaumeblanc/ozz-animation/blob/0.17.0/src/animation/offline/animation_optimizer.cc#L267-L280) reduces keys by tolerance before [interpolating transforms](https://github.com/guillaumeblanc/ozz-animation/blob/0.17.0/src/animation/runtime/sampling_job.cc#L405-L410). [three.js](https://github.com/mrdoob/three.js/blob/7817146e973c0c02deb8f854665f920e9d36a277/src/math/Interpolant.js#L120-L238) searches nearby intervals and falls back to binary search. Test the cost of producing the keys as well as finding them. Preserve authored events and discontinuities. Compare a direct curve, reduced keys with interpolation, and the current full solve at identical camera times including between keys.

[Ceres 2.2.0](https://github.com/ceres-solver/ceres-solver/blob/2.2.0/include/ceres/internal/numeric_diff.h) provides a per-parameter numerical differentiation reference. A projected bound can make two otherwise different perturbations coincide. [Box2D 3.1.1](https://github.com/erincatto/box2d/blob/v3.1.1/src/world.c#L638) advances a world by the requested step. Replaying every earlier step for every requested output is a separate caller choice. These comparisons establish alternatives to measure. They do not establish which upstream a contributor studied or prove a faulty port.

## How to read passing and failing cases

The same slow file can contain a fast failure and an expensive success. Compare each timed case to its test body and its production call before changing the algorithm. Preserve the assertions and the full input set.

| Evidence at e004e08984 | What to measure separately |
| --- | --- |
| [Meeting](../../gallery/src/checks/SCENES_EVERYDAY.test.ts) failed four times in 138,520 ms. The CI revision plays and judges each take before the assertions and the three verdict rates. | A refusal exits before the later rates. Time composition, preparation, sampling and judgment separately. The tree's fourth rate came later. |
| [Column to square](../../gallery/src/checks/SCENE_COLUMN_TO_SQUARE.test.ts) passed four variants in 55,296 ms. The default took 17,105 ms. | The test plays the take before requesting a few bone readings. Split multi-performer preparation from the reads at start, line, arrival and end. |
| [Vehicle trajectories](../../gallery/src/playground/package/playgroundVehicleTrajectory.test.ts) passed its single test in 52,130 ms. It visits every scene and every object with a trajectory. | Count model builds and trajectory preparations by producer. The test admits the ride without a frame sweep. Dividing by one test overstates the cost of one ride. |
| [Baked animal track](../../gallery/src/takes/package/TakeCompute.test.ts) took 6,104 ms for one case. It compares both animals at every frame after encoding and decoding. | The loop uses `SceneTrack.sample` twice per frame across the two subjects, binding again and returning every group. Bind once and compare the same carried parts with one frame read. Measure the two live models separately from the take. |
| [Quadruped gait](../../packages/archetypes/src/internal/quadruped-placement/rideQuadruped.test.ts) passed the apex case in 10,160 ms. Its 0 through 6 × 240 inclusive loop reads 1,441 poses and their shapes. | The whole-case average is about 7.05 ms per iteration including setup and assertions. Profile preparation, pose, shape extraction and the test's apex measurements individually. |
| [Hull distances](../../packages/engine/src/physics/AutoMovieEnginePhysics.test.ts) passed the convex-hull case in 20,812 ms. The independent oracle uses up to 60 hulls, 134 segment trials per hull and 48 point-distance evaluations per search. | The loop allows up to 385,920 oracle evaluations. Time the oracle apart from the nearest-surface implementation. Preserve the independent comparison. |
| [Soft cord](../../packages/engine/src/soft/softCordXpbd.test.ts) passed the coil case in 9,297 ms. The observer checks each of 1,711 nonadjacent segment pairs for 480 steps. | The observer alone requests 821,280 segment comparisons. Separate observer time from 16 solver sweeps per step. This case already advances once through the interval. |
| [Crowd](../../packages/engine/src/motion/AutoMovieEngineMotionCrowd.test.ts) passed an anticipation and ordering case in 14,357 ms. [Following](../../packages/engine/src/internal/crowd-motion/steer-auto-movie-crowd-geometry/prepareFollow.test.ts) passed a two-case file in 35 ms including 40,000 updates with one prepared follower. | Count neighborhood scans and integrations per scenario before blaming the follower. Separate obstacle sampling and test pair checks from trajectory reads. |
| [Construction](../../packages/engine/src/geometry/AutoMovieEngineConstruction.test.ts) took 64,330 ms. Two failures took 2,283 and 3,282 ms. Two successes alone took 13,020 and 12,817 ms. | Measure surface generation and independent mesh checks on the successful fork and fill cases. Fixing the failures alone leaves most of this file's cost. |
| [Mastering](../../packages/engine/src/internal/sound-limiting/masterProductionSound.test.ts) took 33,913 ms for one case. [Mastering code](../../packages/engine/src/internal/sound-limiting/masterProductionSound.ts) has up to five gain, limiting and loudness passes. [The meter](../../packages/engine/src/internal/loudness-metering/measureLoudnessState.test.ts) tests a 20-second reference at 48 kHz with varying chunk sizes. | Count actual attempts and audio frames processed, including the test's reference measurement. These passes can dominate rendering tests even when poses are cheap. |
| [Source digest](../../packages/host/src/internal/capture/digestCaptureSource.test.ts) passed in 46,858 ms. The installed SDK and tracked-file cases took 18,354 and 11,988 ms. | Count Git operations, directory visits and bytes hashed through edits. These tests exercise invalidation across multiple snapshots, outside the per-frame sampler. |
| [Cartoon face](../../packages/render/src/internal/polygon-body/prepareCartoonFaceDriver.test.ts) passed five tests in 269 ms. One case prepares three blink modes and reads 6,000 frames per mode. [Transverse turns](../../packages/engine/src/internal/motion-chain/transverseTurns.test.ts) took 86 ms including 20,000 reads. | Both loops put binding outside the inner reads. Keep them as controls when profiling high-count loops. A high iteration count alone does not establish excess. |
| [Small solver tests](../../packages/engine/src/internal/digit-reach/prepareFitDigitDescent.test.ts) passed in 3 ms. [Soft-body sampling](../../packages/engine/src/internal/soft-body-solver/prepareSampleSoftBody.test.ts), [fluid sampling](../../packages/engine/src/internal/fluid-solver/sampleFluidDomain.test.ts) and [lighting](../../packages/engine/src/internal/scene-graph/resolve/resolveShotLighting.test.ts) each passed in 2 ms. | The fixtures use small systems or a few reads. The work counters above expose growth hidden by the file duration. Include long, repeated, backward and interleaved reads before classifying these APIs. |

## Website runs

The latest bake used three workers and zero cached results. It reported 98 new takes, 76 unexpected scene refusals and three worker failures. The scene step reported 174 takes judged by the bake, 490 to play and 207 of 677 jobs passed. Its totals include additional checks. Do not add bake and scene totals as distinct productions. Export and smoke never ran. The website's 43 unit tests passed separately.

| Stage | Dispatched | Queued timeouts | Starting | Computing | Encoding | Worker failures |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Previous bake | 191/352 | 161 | 1 | 17 | 0 | 6 |
| Latest bake | 193/352 | 159 | 0 | 16 | 0 | 3 |
| Previous scene checks | 213/503 | 290 | 0 | 10 | 0 | 0 |
| Latest scene checks | 224/496 | 272 | 0 | 10 | 0 | 0 |

Of 457 latest expirations, 431 occurred before dispatch. Only 26 reached computing. Some already running when the global budget expired had less than their normal allowance. Classify those separately from a per-job limit. Compare [bake dispatch](../../website/build/bakeWorkerPool.ts), [scene reuse](../../website/build/scenes.ts) and the [take observer](../../gallery/src/takes/package/TakeCompute.ts). The observer's preparation timestamp precedes textile setup, display binding and reading the frame grid. Time these independently before attributing the entire remainder to `time(t)`.

The 200 latest worker rows marked `baked` with an elapsed time include 98 bake rows and 102 scene-check rows. Of these, 82 reached 10 seconds and 26 reached 30 seconds. These are completed worker jobs, including grouped checks. A dash means no row at or above that cutoff for this stage. The rows below retain all jobs of at least 10 seconds by stage. They are elapsed job durations under concurrency.

| Worker job | Bake ms | Scene-check variant and ms |
| --- | ---: | --- |
| Victory lap with a low five | — | 186796 |
| Farewell | — | 161891 |
| mat-work | 119555 | — |
| wine-toast | — | Other bodies 116510 |
| snapshot | — | Every performer novice 85229 |
| cafe | 26963 | Another seed 69405, Every performer novice 37360 |
| rehearsing-reactions | 39001 | Every performer novice 68313, Other bodies 40066, Another seed 38870 |
| Office, Fall and Rise, Dinner, Sneaking In, Arm Wrestle, Fingers at Work, and Grappling Rehearsal | — | 53632 |
| powder-room | 36491 | Every performer novice 52394, Other bodies 51458, Another seed 50275 |
| dressing-room | — | Other bodies 50581 |
| talking-hands | — | Every performer novice 43656, Another seed 40960 |
| vehicles | — | 42867 |
| driving-a-screw | 42702 | — |
| street-corner | 29524 | Every performer novice 40851, Another seed 38361 |
| office | 40812 | Other bodies 25575, Every performer novice 23451, Another seed 19502 |
| charades | — | Every performer novice 32251, Other bodies 24984 |
| farmers-carry | 31011 | — |
| hands-down-and-up | 21531 | Other bodies 29998, Every performer novice 29401, Another seed 24582 |
| standoff | 29575 | — |
| night-out | 18953 | Other bodies 28129, Every performer novice 28111, Another seed 26037 |
| judo-randori | 26163 | — |
| schoolyard-games | 26031 | — |
| floor-circuit | 25798 | — |
| sorting-recycling | 17288 | Other bodies 25612, Every performer novice 25466, Another seed 23989 |
| rescue | 25413 | — |
| meeting | — | Other bodies 25194 |
| picnic | 20116 | Another seed 24899, Every performer novice 24095 |
| gym-floor | — | Other bodies 24380 |
| swim-strokes | 23792 | — |
| park-rest | 16887 | Every performer novice 23675, Another seed 23257, Other bodies 14063 |
| load-the-washer | 15967 | Every performer novice 20811 |
| a-bicycle-ride | 20780 | — |
| saloon-gunfight | 18984 | — |
| walking-with-walker | 14275 | Every performer novice 18845, Another seed 18154 |
| upper-explanation | — | Every performer novice 18431, Another seed 15660, Other bodies 12172 |
| parade | 13054 | Another seed 17799, Every performer novice 15862, Other bodies 15347 |
| ride-out | 15663 | — |
| walk-and-talk | — | Every performer novice 13416, Another seed 10731 |
| entry-gate | — | Other bodies 13245, Every performer novice 10371, Another seed 10138 |
| supported-chair-to-bed | — | Every performer novice 12954, Another seed 11473 |
| street-carriage | 10785 | — |

## Coverage and selection

I parsed tracked and visible untracked JS and TS sources under packages, Gallery, website, scripts, config and experimental, excluding declarations and the separately assigned motions source. The first pass over 24,342 files at `151f8acecb` found 38,889 function bodies, 136,560 named calls inside functions and 2,755 possible time readers. It flagged 209 direct preparation calls in these readers, 330 possible indirect paths, 83 calls with solver, planning or similar names and 276 preparation sites in explicit loops. These overlap. Resolving local declarations and named imports without a type checker can misidentify same-name calls and miss callbacks, dynamic dispatch or aliases. I traced the high-risk paths above to their callers and separated conditional binding from unconditional work.

A second parse excluded the whole motions package and included integration sources. Its 30,328 files comprised 24,343 source or configuration files and 5,985 tests or test helpers. It found interpolation or table-related calls in 314 production files and solver-like names in 341. Those counts include mathematical and geometry utilities. They indicate review scope, not proven defects. Both parses returned zero syntax diagnostics. The checkout was changing during inspection.

The test-function pass parsed 5,540 test and integration files with zero syntax diagnostics, including two new Gallery files outside the selected CI revision, `SCENE_BREAKAWAY.test.ts` and `playgroundFracture.test.ts`. It inspected 17,527 directly identifiable callback or scenario bodies and followed same-file named helpers. I separately read the imported [clip callback](../../packages/engine/src/internal/test/engine/verifyFiniteClipSampling.ts). A function argument called `test` and a `test.program` property were false matches. Parameterized tests create multiple cases from one callback. Counts of bodies and CI cases therefore differ.

Of the 17,527 bodies, 7,321 contained loops or collection operations, 1,644 nested them, 3,591 called a preparation function and 1,730 placed preparation, sampling or another candidate operation inside an iteration. These are lexical signals including same-file helpers. The counter probes and controls above cover frequent operations even in files below the timing index threshold. A human cost attribution for every one of the 17,527 bodies would require measuring the remaining indirect and data-dependent paths.

The CI file sets matched the Git tree at `e004e08984` for all 5,521 workspace files outside motions, 13 website files and four integration scenarios. Of 17,873 Vitest cases, 17,841 passed and 32 failed in 24 files. All 5,534 suite paths have a reported duration on both revisions. The same 24 paths failed on both. The logs exposed 421 individual timed case lines, including all 32 failures and 389 successes. Of the latter, 127 took at least a second. The other 17,452 cases have file totals and source-level work estimates only. A file total includes multiple cases and can include fixtures. It cannot assign an exact duration to an unreported case.

The four integration scenarios passed in 57,112 ms by the runner's clock. Motion take save and reopen took 6,709 ms, native module verification 11,357 ms, prop exchange 10,187 ms and template instruction links 7,734 ms. The CI integration step lasted 257 seconds including startup and plugin preparation. The separate [installed SDK job](https://github.com/samchon/automovie/actions/runs/49102592239) reported 5/5 in 8,755 ms. The [startup job](https://github.com/samchon/automovie/actions/runs/49102592267) reported 1/1 in 38 ms. Keep those host and installation measurements separate from Vitest.

| Workspace | Files | Failing files | Passing cases | Failing cases | Passed files ≥1 s | Timed case lines |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| config | 2 | 0 | 2 | 0 | 0 | 0 |
| gallery | 15 | 1 | 80 | 4 | 7 | 27 |
| packages/archetypes | 1052 | 6 | 3553 | 7 | 32 | 121 |
| packages/cli | 108 | 0 | 415 | 0 | 4 | 11 |
| packages/engine | 3358 | 14 | 10454 | 15 | 30 | 185 |
| packages/evidence | 21 | 0 | 49 | 0 | 0 | 1 |
| packages/human | 137 | 0 | 479 | 0 | 6 | 17 |
| packages/ingest | 35 | 0 | 218 | 0 | 2 | 3 |
| packages/recovery | 214 | 1 | 634 | 1 | 2 | 14 |
| packages/render | 523 | 1 | 1732 | 4 | 4 | 20 |
| packages/template | 8 | 0 | 23 | 0 | 1 | 2 |
| packages/viewer | 48 | 1 | 159 | 1 | 0 | 18 |
| website | 13 | 0 | 43 | 0 | 1 | 2 |

## File timing index

The 118 rows cover every failing file and every file that reached one second on either revision. The cutoff orders follow-up work and sets no acceptance threshold. Of 89 currently passing files above that threshold, 86 reached it on both runs. The earlier run had 91 passing files above it. Durations are milliseconds. The final column gives the longest individually reported passing case in the latest run, even in a failing file. A dash indicates no individual passing time in the log.

Use the group to select the measurement boundary. Take separates composition, preparation, per-frame work, packing and judgment. Paths separates trajectory construction, contact fitting and interpolation. Physics separates admission, stepping, replay and the independent oracle. Geometry separates mesh construction, topology checks and per-pose work. Catalog separates seeded fixture generation from live model work. Field isolates spatial or numerical queries. Inspection separates frame placement from validation. Host isolates process and filesystem costs. Audio counts samples and passes.

| Test source | Group | Passed/total | Previous ms | Latest ms | Longest reported pass ms |
| --- | --- | ---: | ---: | ---: | ---: |
| [gallery/SCENES_EVERYDAY](../../gallery/src/checks/SCENES_EVERYDAY.test.ts) | Take | 0/4 | 200575 | 138520 | — |
| [engine/AutoMovieEngineConstruction](../../packages/engine/src/geometry/AutoMovieEngineConstruction.test.ts) | Geometry | 23/25 | 76550 | 64330 | 13020 |
| [gallery/SCENE_COLUMN_TO_SQUARE](../../gallery/src/checks/SCENE_COLUMN_TO_SQUARE.test.ts) | Take | 4/4 | 65306 | 55296 | 17105 |
| [gallery/playgroundVehicleTrajectory](../../gallery/src/playground/package/playgroundVehicleTrajectory.test.ts) | Take | 1/1 | 49408 | 52133 | 52130 |
| [engine/AutoMovieEngineConstructionSplitCompose](../../packages/engine/src/geometry/AutoMovieEngineConstructionSplitCompose.test.ts) | Geometry | 9/9 | 52933 | 49630 | 16940 |
| [cli/digestCaptureSource](../../packages/host/src/internal/capture/digestCaptureSource.test.ts) | Host | 5/5 | 97612 | 46858 | 18354 |
| [engine/AutoMovieEngineSound](../../packages/engine/src/sound/AutoMovieEngineSound.test.ts) | Audio | 6/6 | 41247 | 39546 | 32221 |
| [engine/masterProductionSound](../../packages/engine/src/internal/sound-limiting/masterProductionSound.test.ts) | Audio | 1/1 | 35224 | 33914 | 33913 |
| [engine/AutoMovieEnginePhysics](../../packages/engine/src/physics/AutoMovieEnginePhysics.test.ts) | Physics | 54/54 | 23685 | 25075 | 20812 |
| [render/mixFilmSound](../../packages/render/src/internal/dialogue-audio/mixFilmSound.test.ts) | Audio | 8/8 | 21596 | 19866 | 10164 |
| [engine/AutoMovieEngineConstructionSplitSeam](../../packages/engine/src/geometry/AutoMovieEngineConstructionSplitSeam.test.ts) | Geometry | 6/6 | 21926 | 19104 | 5432 |
| [engine/renderProductionSound](../../packages/engine/src/internal/sound-rendering/renderProductionSound.test.ts) | Audio | 14/14 | 20637 | 18288 | 11185 |
| [engine/AutoMovieEngineMotionCrowd](../../packages/engine/src/motion/AutoMovieEngineMotionCrowd.test.ts) | Paths | 8/8 | 21280 | 16219 | 14357 |
| [gallery/SCENES_ENTITY](../../gallery/src/scenes/data/SCENES_ENTITY.test.ts) | Take | 10/10 | 16002 | 14631 | 12396 |
| [gallery/SCENE_CHARIOT_DRIVE](../../gallery/src/checks/SCENE_CHARIOT_DRIVE.test.ts) | Take | 4/4 | 16688 | 14378 | 4468 |
| [engine/measureLoudnessState](../../packages/engine/src/internal/loudness-metering/measureLoudnessState.test.ts) | Audio | 6/6 | 13655 | 13955 | 9624 |
| [engine/AutoMovieEngineSweep](../../packages/engine/src/geometry/AutoMovieEngineSweep.test.ts) | Geometry | 13/13 | 15863 | 13740 | 3813 |
| [engine/softCordXpbd](../../packages/engine/src/soft/softCordXpbd.test.ts) | Physics | 5/5 | 17655 | 13413 | 9297 |
| [render/selectFilmSubject](../../packages/render/src/internal/production-scheduling/selectFilmSubject.test.ts) | Audio | 10/10 | 13326 | 12897 | 12813 |
| [archetypes/createThrowingCircleArchetype](../../packages/archetypes/src/internal/sport-implements/createThrowingCircleArchetype.test.ts) | Catalog | 4/4 | 10126 | 12511 | 12448 |
| [archetypes/rideQuadruped](../../packages/archetypes/src/internal/quadruped-placement/rideQuadruped.test.ts) | Paths | 4/4 | 11027 | 11671 | 10160 |
| [human/AutoMovieHumanCanonicalSolids](../../packages/human/src/skeleton/AutoMovieHumanCanonicalSolids.test.ts) | Geometry | 1/1 | 12275 | 11603 | 11602 |
| [engine/lowerFilmSoundEvents](../../packages/engine/src/internal/sound-planning/lowerFilmSoundEvents.test.ts) | Audio | 10/10 | 14722 | 11389 | 9072 |
| [archetypes/archetypeCaptureCatalog](../../packages/archetypes/src/executable/internal/archetypeCaptureCatalog.test.ts) | Catalog | 84/84 | 12872 | 10779 | 884 |
| [gallery/sceneChecks](../../gallery/src/checks/sceneChecks.test.ts) | Take | 12/12 | 10565 | 9844 | 3911 |
| [render/observePlacedInspectionCamera](../../packages/render/src/internal/camera-inspection/observePlacedInspectionCamera.test.ts) | Inspection | 1/1 | 6930 | 6585 | 6585 |
| [engine/AutoMovieEngineBuiltRoute](../../packages/engine/src/architecture/AutoMovieEngineBuiltRoute.test.ts) | Paths | 7/7 | 6651 | 6149 | 5445 |
| [gallery/TakeCompute](../../gallery/src/takes/package/TakeCompute.test.ts) | Take | 1/1 | 6027 | 6110 | 6104 |
| [engine/AutoMovieEnginePhysicalSimulation](../../packages/engine/src/physics/AutoMovieEnginePhysicalSimulation.test.ts) | Physics | 16/16 | 6253 | 6077 | 4426 |
| [archetypes/prepareQuadrupedRidePose](../../packages/archetypes/src/internal/quadruped-placement/prepareQuadrupedRidePose.test.ts) | Paths | 25/25 | 6697 | 5598 | 368 |
| [archetypes/createLightArchetype](../../packages/archetypes/src/internal/seeded-parameters/createLightArchetype.test.ts) | Catalog | 5/5 | 7478 | 5160 | 5145 |
| [archetypes/createPourVesselArchetype](../../packages/archetypes/src/internal/container-geometry/createPourVesselArchetype.test.ts) | Catalog | 6/6 | 6894 | 4771 | 4690 |
| [human/attachHumanEyelidPort](../../packages/human/src/internal/head/eyelid-port/attachHumanEyelidPort.test.ts) | Geometry | 4/4 | 5449 | 4641 | 2094 |
| [human/humanNails](../../packages/human/src/internal/limbs/nails/humanNails.test.ts) | Geometry | 7/7 | 6852 | 4570 | 3611 |
| [archetypes/layEquineTack](../../packages/archetypes/src/internal/equine-equipment/layEquineTack.test.ts) | Paths | 6/6 | 6110 | 4340 | 1442 |
| [cli/renderVideoImplementation](../../packages/host/src/internal/render/renderVideoImplementation.test.ts) | Host | 24/24 | 3591 | 4258 | 925 |
| [human/AutoMovieHumanCanonicalBody](../../packages/human/src/skeleton/AutoMovieHumanCanonicalBody.test.ts) | Geometry | 5/5 | 4018 | 4247 | 2171 |
| [archetypes/createCarArchetype](../../packages/archetypes/src/internal/road-vehicle-geometry/createCarArchetype.test.ts) | Catalog | 8/8 | 5069 | 4184 | 3764 |
| [archetypes/planEquineFlight](../../packages/archetypes/src/internal/equine-flight/planEquineFlight.test.ts) | Paths | 2/2 | 4919 | 3562 | 3259 |
| [archetypes/layerEquineBreathingArchetype](../../packages/archetypes/src/internal/quadruped-anatomy/layerEquineBreathingArchetype.test.ts) | Paths | 7/7 | 3908 | 3414 | 3061 |
| [cli/runProductionCheck](../../packages/host/src/internal/production/check/runProductionCheck.test.ts) | Host | 17/17 | 2448 | 3304 | 1071 |
| [archetypes/createCartArchetype](../../packages/archetypes/src/internal/seeded-parameters/createCartArchetype.test.ts) | Catalog | 6/6 | 3425 | 2987 | 2150 |
| [gallery/PlaygroundObjects](../../gallery/src/playground/package/PlaygroundObjects.test.ts) | Take | 9/9 | 3383 | 2818 | 1741 |
| [recovery/refineRecoveryCameraMapFeasible](../../packages/recovery/src/internal/camera-sparse-fit/refineRecoveryCameraMapFeasible.test.ts) | Field | 3/3 | 3068 | 2792 | 2696 |
| [engine/rigSurfaceNetwork](../../packages/engine/src/internal/surface-rig/rigSurfaceNetwork.test.ts) | Geometry | 4/4 | 3170 | 2767 | 1547 |
| [archetypes/createStillRingsArchetype](../../packages/archetypes/src/internal/suspended-apparatus/createStillRingsArchetype.test.ts) | Catalog | 5/5 | 2422 | 2743 | 2703 |
| [render/renderDrawnVideo](../../packages/render/src/internal/video-rendering/renderDrawnVideo.test.ts) | Audio | 13/13 | 3365 | 2737 | 2684 |
| [archetypes/createArmourArchetype](../../packages/archetypes/src/internal/seeded-parameters/createArmourArchetype.test.ts) | Catalog | 7/7 | 2968 | 2715 | 957 |
| [engine/AutoMovieEngineSolidClip](../../packages/engine/src/geometry/AutoMovieEngineSolidClip.test.ts) | Geometry | 2/2 | 1665 | 2609 | 2601 |
| [website/BakeJobs](../../website/src/baked/BakeJobs.test.ts) | Take | 3/3 | 2533 | 2464 | 2392 |
| [engine/AutoMovieEnginePhysicalPlayback](../../packages/engine/src/physics/AutoMovieEnginePhysicalPlayback.test.ts) | Physics | 5/5 | 1887 | 2351 | 1451 |
| [archetypes/createCohortQuadruped](../../packages/archetypes/src/internal/quadruped-placement/createCohortQuadruped.test.ts) | Catalog | 5/5 | 2223 | 2106 | 1456 |
| [engine/AutoMovieEngineRandom](../../packages/engine/src/random/AutoMovieEngineRandom.test.ts) | Field | 4/4 | 3060 | 2104 | 2047 |
| [archetypes/followQuadrupedTail](../../packages/archetypes/src/internal/quadruped-anatomy/followQuadrupedTail.test.ts) | Paths | 7/7 | 2251 | 2042 | 518 |
| [human/humanCanonicalBodyPrepare](../../packages/human/src/internal/canonical-body/canonical-body/humanCanonicalBodyPrepare.test.ts) | Geometry | 4/4 | 1522 | 2032 | 1224 |
| [engine/AutoMovieEngineGeometry](../../packages/engine/src/geometry/AutoMovieEngineGeometry.test.ts) | Geometry | 12/12 | 2365 | 1962 | 1288 |
| [engine/soundWaveform](../../packages/engine/src/internal/sound-rasters/soundWaveform.test.ts) | Audio | 1/1 | 1332 | 1958 | 1957 |
| [engine/AutoMovieEngineXpbdWorld](../../packages/engine/src/physics/AutoMovieEngineXpbdWorld.test.ts) | Physics | 3/3 | 3344 | 1951 | 1409 |
| [archetypes/createLariatArchetype](../../packages/archetypes/src/internal/sport-implements/createLariatArchetype.test.ts) | Catalog | 5/5 | 1537 | 1894 | 1880 |
| [engine/solidClipRail](../../packages/engine/src/internal/solid-rail/solidClipRail.test.ts) | Geometry | 4/4 | 1469 | 1865 | 1148 |
| [archetypes/createBagArchetype](../../packages/archetypes/src/internal/container-geometry/createBagArchetype.test.ts) | Catalog | 4/4 | 1481 | 1834 | 1324 |
| [archetypes/createDrinkwareArchetype](../../packages/archetypes/src/internal/tableware-geometry/createDrinkwareArchetype.test.ts) | Catalog | 5/5 | 1879 | 1800 | 1323 |
| [archetypes/createBowlingLaneArchetype](../../packages/archetypes/src/internal/sport-implements/createBowlingLaneArchetype.test.ts) | Catalog | 5/5 | 2231 | 1594 | 1559 |
| [engine/AutoMovieEnginePhysicalBalance](../../packages/engine/src/physics/AutoMovieEnginePhysicalBalance.test.ts) | Physics | 8/8 | 1186 | 1558 | 1107 |
| [engine/AutoMovieEngineConicHermiteField](../../packages/engine/src/geometry/AutoMovieEngineConicHermiteField.test.ts) | Geometry | 1/1 | 3563 | 1537 | 1536 |
| [engine/AutoMovieEngineMaterial](../../packages/engine/src/material/AutoMovieEngineMaterial.test.ts) | Field | 4/4 | 1847 | 1529 | 1261 |
| [human/solveHumanNeutralThumbRotation](../../packages/human/src/internal/limbs/neutral-thumb/solveHumanNeutralThumbRotation.test.ts) | Geometry | 4/4 | 1572 | 1506 | 1498 |
| [archetypes/createBalanceBeamArchetype](../../packages/archetypes/src/internal/balance-apparatus/createBalanceBeamArchetype.test.ts) | Catalog | 4/4 | 1278 | 1505 | 1499 |
| [recovery/createRecoveryCameraScene](../../packages/recovery/src/internal/camera-estimation/createRecoveryCameraScene.test.ts) | Field | 4/4 | 1669 | 1467 | 478 |
| [ingest/resampleProductionAudio](../../packages/ingest/src/internal/wave/resampleProductionAudio.test.ts) | Audio | 9/9 | 1597 | 1461 | 1073 |
| [archetypes/createProjectileArchetype](../../packages/archetypes/src/internal/seeded-parameters/createProjectileArchetype.test.ts) | Catalog | 7/7 | 2021 | 1455 | 1444 |
| [archetypes/createMobilityAidArchetype](../../packages/archetypes/src/internal/mobility-aid-geometry/createMobilityAidArchetype.test.ts) | Catalog | 3/3 | 1590 | 1430 | 1427 |
| [engine/AutoMovieEngineConstructionSplitBand](../../packages/engine/src/geometry/AutoMovieEngineConstructionSplitBand.test.ts) | Geometry | 1/1 | 2022 | 1401 | 1400 |
| [engine/AutoMovieEngineMotionTrajectory](../../packages/engine/src/motion/AutoMovieEngineMotionTrajectory.test.ts) | Paths | 8/8 | 1657 | 1390 | 1348 |
| [engine/solidClipTrim](../../packages/engine/src/internal/solid-rail/solidClipTrim.test.ts) | Geometry | 3/3 | 1430 | 1360 | 861 |
| [archetypes/planQuadrupedLateralRestArchetype](../../packages/archetypes/src/internal/articulated-placement/planQuadrupedLateralRestArchetype.test.ts) | Paths | 3/3 | 1421 | 1326 | 858 |
| [archetypes/createEquineTeamArchetype](../../packages/archetypes/src/internal/equine-equipment/createEquineTeamArchetype.test.ts) | Paths | 3/3 | 1780 | 1311 | 1181 |
| [archetypes/createSwordArchetype](../../packages/archetypes/src/internal/stage-prop-geometry/createSwordArchetype.test.ts) | Catalog | 7/8 | 1561 | 1235 | 1172 |
| [archetypes/createKendoArmourArchetype](../../packages/archetypes/src/internal/sport-implements/createKendoArmourArchetype.test.ts) | Catalog | 5/5 | 1610 | 1233 | 1228 |
| [archetypes/createBarrelArchetype](../../packages/archetypes/src/internal/furniture-geometry/createBarrelArchetype.test.ts) | Catalog | 2/2 | 1046 | 1228 | 1221 |
| [archetypes/createSiegeEngineArchetype](../../packages/archetypes/src/internal/stage-mechanisms/createSiegeEngineArchetype.test.ts) | Catalog | 8/8 | 1384 | 1202 | — |
| [engine/prepareResolveContactEvents](../../packages/engine/src/internal/continuous-contact/prepareResolveContactEvents.test.ts) | Physics | 12/12 | 1245 | 1194 | 839 |
| [archetypes/terrainEnvironmentArchetype](../../packages/archetypes/src/internal/terrain-grading/terrainEnvironmentArchetype.test.ts) | Field | 5/5 | 1915 | 1179 | 740 |
| [engine/prepareXpbdWorldStep](../../packages/engine/src/internal/xpbd-world/prepareXpbdWorldStep.test.ts) | Physics | 4/4 | 541 | 1170 | 746 |
| [archetypes/createFoodArchetype](../../packages/archetypes/src/internal/handheld-accessories/createFoodArchetype.test.ts) | Catalog | 7/7 | 1128 | 1166 | 1138 |
| [template/AutoMovieTemplateScaffold](../../packages/template/src/scaffold/AutoMovieTemplateScaffold.test.ts) | Host | 2/2 | 1431 | 1143 | 674 |
| [archetypes/createDiscusArchetype](../../packages/archetypes/src/internal/sport-implements/createDiscusArchetype.test.ts) | Catalog | 4/4 | 1174 | 1126 | 1115 |
| [archetypes/layerCanineAttentionArchetype](../../packages/archetypes/src/internal/equine-body-placement/layerCanineAttentionArchetype.test.ts) | Paths | 4/4 | 1147 | 1116 | 310 |
| [engine/plantingCluster](../../packages/engine/src/soft/plantingCluster.test.ts) | Field | 8/8 | 992 | 1077 | 1071 |
| [cli/runFfmpeg](../../packages/host/src/internal/ffmpeg/runFfmpeg.test.ts) | Host | 6/6 | 894 | 1067 | — |
| [ingest/AutoMovieIngestAudio](../../packages/ingest/src/audio/AutoMovieIngestAudio.test.ts) | Audio | 1/1 | 1284 | 1049 | 1049 |
| [archetypes/createTablewareArchetype](../../packages/archetypes/src/internal/tableware-geometry/createTablewareArchetype.test.ts) | Catalog | 5/5 | 1016 | 1006 | 851 |
| [archetypes/archetypeQuadrupedMarks](../../packages/archetypes/src/executable/internal/archetypeQuadrupedMarks.test.ts) | Paths | 3/4 | 1214 | 985 | 307 |
| [engine/solidIntersectionTrace](../../packages/engine/src/internal/solid-trace/solidIntersectionTrace.test.ts) | Geometry | 1/1 | 1035 | 977 | 973 |
| [archetypes/planQuadrupedRestArchetype](../../packages/archetypes/src/internal/quadruped-anatomy/planQuadrupedRestArchetype.test.ts) | Paths | 8/8 | 1322 | 896 | — |
| [render/prepareDrawInspectionMarks](../../packages/render/src/internal/draw-session/prepareDrawInspectionMarks.test.ts) | Inspection | 1/1 | 1037 | 841 | 841 |
| [render/createRenderPolygonFigure](../../packages/render/src/internal/polygon-body/createRenderPolygonFigure.test.ts) | Geometry | 7/7 | 1129 | 730 | 570 |
| [engine/AutoMovieEngineShotContract](../../packages/engine/src/film/AutoMovieEngineShotContract.test.ts) | Inspection | 5/5 | 1155 | 574 | 416 |
| [engine/AutoMovieEnginePopulationRuntime](../../packages/engine/src/populationRuntime/AutoMovieEnginePopulationRuntime.test.ts) | Paths | 16/17 | 524 | 555 | 107 |
| [viewer/mountInspectorScene](../../packages/viewer/src/internal/inspection/mountInspectorScene.test.ts) | Host | 17/18 | 438 | 388 | 67 |
| [engine/AutoMovieEngineModelValidation](../../packages/engine/src/validation/AutoMovieEngineModelValidation.test.ts) | Host | 11/12 | 116 | 94 | 20 |
| [engine/AutoMovieEngineCollision](../../packages/engine/src/validation/AutoMovieEngineCollision.test.ts) | Physics | 3/4 | 82 | 57 | 31 |
| [engine/AutoMovieEngineCameraClearance](../../packages/engine/src/film/AutoMovieEngineCameraClearance.test.ts) | Inspection | 2/3 | 122 | 56 | 10 |
| [engine/AutoMovieEngineEffect](../../packages/engine/src/effectRuntime/AutoMovieEngineEffect.test.ts) | Inspection | 5/6 | 31 | 51 | 11 |
| [engine/AutoMovieEngineMotionStride](../../packages/engine/src/motion/AutoMovieEngineMotionStride.test.ts) | Physics | 3/4 | 84 | 46 | 15 |
| [archetypes/buildStageBladeConstruction](../../packages/archetypes/src/internal/stage-prop-geometry/buildStageBladeConstruction.test.ts) | Catalog | 4/5 | 14 | 35 | 4 |
| [archetypes/createStageBayonetArchetype](../../packages/archetypes/src/internal/stage-prop-geometry/createStageBayonetArchetype.test.ts) | Catalog | 2/3 | 22 | 28 | 8 |
| [engine/stripConstructionSplitBand](../../packages/engine/src/internal/construction-split/stripConstructionSplitBand.test.ts) | Geometry | 3/4 | 58 | 23 | 8 |
| [engine/createConstructionSplitBandBuild](../../packages/engine/src/internal/construction-split/createConstructionSplitBandBuild.test.ts) | Geometry | 3/4 | 19 | 18 | 9 |
| [recovery/realizeRecoveryTensorFamilies](../../packages/recovery/src/internal/atlas-compilation/realizeRecoveryTensorFamilies.test.ts) | Field | 2/3 | 37 | 17 | 1 |
| [engine/measurePlacedContact](../../packages/engine/src/internal/collision-validation/measurePlacedContact.test.ts) | Physics | 2/3 | 15 | 12 | 1 |
| [archetypes/buildStageCarrierConstruction](../../packages/archetypes/src/internal/stage-prop-geometry/buildStageCarrierConstruction.test.ts) | Catalog | 1/3 | 20 | 11 | 0 |
| [archetypes/buildStageShaftConstruction](../../packages/archetypes/src/internal/stage-prop-geometry/buildStageShaftConstruction.test.ts) | Catalog | 3/4 | 22 | 10 | 1 |
| [engine/supportStations](../../packages/engine/src/internal/curve/engineViewOutline/supportStations.test.ts) | Geometry | 2/3 | 5 | 10 | 1 |
| [render/decodeRecordedInspectionCamera](../../packages/render/src/internal/camera-inspection/decodeRecordedInspectionCamera.test.ts) | Host | 2/6 | 43 | 9 | 0 |
| [engine/solidRailSolveSection](../../packages/engine/src/internal/solid-rail/solidRailSolveSection.test.ts) | Geometry | 2/3 | 8 | 8 | 2 |
| [engine/triangulatePolygon](../../packages/engine/src/internal/drawing-triangles/triangulatePolygon.test.ts) | Geometry | 2/3 | 14 | 5 | 0 |
| [engine/constructionSplitRealizeOnRing](../../packages/engine/src/internal/construction-split/constructionSplitRealizeOnRing.test.ts) | Geometry | 2/3 | 6 | 4 | 0 |
