# Remaining optimization work

Start with the [December 14 handover](handover.md) for the current implementation and verification limits. Use [6e5eef9ea8](https://github.com/samchon/automovie/commit/6e5eef9ea8) for the source review. The [consolidated plan](plan.md) sets the development order. The [motion](../performance/motion-cost-plan.md) and [engine](../performance/engine-cost-plan.md) inventories identify the workloads. Keep the [December 12 inventory](https://github.com/samchon/automovie/blob/6e5eef9ea8/.wiki/optimization/remaining.md) as historical context.

## Source coverage beyond the 14 candidates

At [5e178cff3f](https://github.com/samchon/automovie/commit/5e178cff3f), the 14 candidates identify specific costs. They do not cover every primitive or prove that a template skips every calculation it does not need. This is a static inventory. It reports no elapsed times or completion percentage.

### Count entry points separately from cases before migration

- [MotionInventory](../../gallery/src/motions/package/MotionInventory.ts) has 421 public owner/member pairs in 67 namespaces. The 63 additional bindings reuse these functions. Four replace an existing key in the map (`putDown`, `handOnHeart`, `blownKiss`, `blownKissSend`), leaving 480 human action names. The 13 mutual records expand to participants separately. A playing form may call a different builder before reaching its template.
- Of the 421 functions, 382 declare delegated mechanics, 20 declare local calculations and 19 lack a mechanics tag on the declaration with the function body. Across the 480 names those counts are 420, 36 and 24. Delegation places the calculation in a shared owner. It gives no guarantee that the owner computes only the channels used.
- The [entity and legged inventory](../../gallery/src/scenes/data/SCENES_ENTITY.test.ts) has 90 function members in 24 other namespaces. All 37 [unstaged law names](../../gallery/src/scenes/data/UNSTAGED_ENTITY_LAWS.ts) belong to those 90. The other 53 still need the scene coverage check. The [direct SDK fixtures](../../website/build/profileEntityFixtures.ts) for the 37 exercise a separate consumer.
- [Profile 49115520550](../ci/motion-profiles.md#complete-run-on-december-13-2026) at `6e5eef9ea8` listed 884 executable cases and 154 gaps across 1,038 rows. A scene can mention several names, repeat them or fail before the next action. The [worker](../../website/build/profileWorker.ts) also includes standalone trials and independent staged variants. Never divide a case count by the number of functions.

### Public primitives and template overlap

At [96d3765c47](https://github.com/samchon/automovie/commit/96d3765c47), four public directories expose **768 callable names** under the [primitive ownership rules](../../.agents/skills/motion/primitives/ownership.md). This is a directory count. Reusable kernels also live elsewhere in Engine.

| SDK source directory | Owners with callables | Function bodies | Callable aliases | Additional overload signatures |
| --- | ---: | ---: | ---: | ---: |
| [Engine motion](../../packages/engine/src/motion/index.ts) | 52 | 231 | 0 | 13 on 6 names |
| [Human authoring](../../packages/motions/src/authoring/index.ts) | 44 | 444 | 3 | 10 on 5 names |
| [Legged](../../packages/motions/src/legged/index.ts) | 5 | 16 | 0 | 0 |
| [Entity](../../packages/motions/src/entity/index.ts) | 19 | 74 | 0 | 0 |

Follow non-type re-exports from the [Engine](../../packages/engine/src/index.ts) and [Motions](../../packages/motions/src/index.ts) entry points. Count one function body per exported namespace/member and inspect exported constants for function aliases. Exclude constructors, data and types. The three [hand frame aliases](../../packages/motions/src/authoring/AutoMovieMotionHumanHandFrame.ts) expose internal readers. Engine motion includes eight envelope functions beside 223 functions under the `AutoMovieEngineMotion` prefix. [Kinematics](../../packages/engine/src/kinematics/index.ts) alone adds 161 bodies outside this boundary. Four [Group](../../packages/motions/src/authoring/AutoMovieMotionHumanGroup.ts) members also appear in the 421 templates (`assistedTransferBody`, `borne`, `bearing`, `reactToCue`). Excluding these leaves 764 names.

[Grammar](../../packages/motions/src/grammar/AutoMovieMotionHumanGrammar.ts) declares 11 axes and eight operators as data. [Chain](../../packages/motions/src/chain/AutoMovieMotionHumanChain.ts) and [ChainCore](../../packages/motions/src/chain/AutoMovieMotionHumanChainCore.ts) declare six methods and inherit `next` and `with` from Engine. Layers use input data. At this baseline the mutual operator named `mutual` and `pair` in its description, but the public builder is `together`. The migration below corrects the description.

All 421 primary template functions resolve through the Motions barrel. [Inventory completeness](../../gallery/src/motions/package/MotionInventory.test.ts) checks the reverse direction through SDK types in CI. The 63 extra rows supply 55 fixed presets, four additional aliases and the four replacements above. Production chains receive functions directly, so user-defined laws have no fixed count.

Compare one-return wrappers by resolved callee and arguments, ignoring type arguments. [Authoring](../../packages/motions/src/authoring/AutoMovieMotionHumanAuthoring.ts) exposes `prepare` and `prepareResult`, [Phases](../../packages/motions/src/authoring/AutoMovieMotionHumanPhases.ts) exposes `sequence` and `sequenceResult`, and [Pose](../../packages/motions/src/authoring/AutoMovieMotionHumanPose.ts) exposes `keys` and `keysResult` with matching calls in each pair. These are the three pairs consolidated below. The two template names `dressingFasten` and `handlingFasten` also accept the same input type and call `prepareFastenAction(context)`. A shared body can still serve distinct contracts, as `seatedFold` and `hurdlerStretch` demonstrate with different parameter types. None of these pairs establishes two executions in one action.

### Public name migration

The authoring change [754317a368](https://github.com/samchon/automovie/commit/754317a368) leaves **444 callable names** in human authoring, with 441 function bodies and three hand readers. The removed methods have no compatibility aliases. Migrate external callers as follows.

| Removed member | Use | Preserved behavior |
| --- | --- | --- |
| `AutoMovieMotionHumanAuthoring.prepare` | `AutoMovieMotionHumanAuthoring.prepareResult` | Same assembly, findings and playable partial result |
| `AutoMovieMotionHumanPhases.sequence` | `AutoMovieMotionHumanPhases.sequenceResult` | Same named instants, aliases, timing and refusals |
| `AutoMovieMotionHumanPose.keysResult` | `AutoMovieMotionHumanPose.keys` | Same key constraints and interval validation |

The three hand readers have different inputs. `prepareAt` reads a displayed performance at a film second, `prepareOfPose` accepts a pose and `prepareOf` consumes resolved bones. The grammar now directs mutual actions to `Chain.together`, passing a chain and a bound playing for each role. The eight operator meanings are unchanged.

| Removed member | Replacement | Check |
| --- | --- | --- |
| `Envelope.prepareSmoother()` | `MotionSampling.prepareMinimumJerk().share` | Compare values near both endpoints after `2d2b2d99cb`. Floating-point rounding can differ. |
| `Machine.drawbridge`, `Machine.crankSlider`, `Machine.ferrisWheel` | `Machine.stroke` with `announce: true` | Retain departure and arrival events in the [three fixtures](../../website/build/profile-entities/machines.ts). |
| `Machine.crane` | `Machine.pickAndPlace` | Preserve the hook and payload binding from `b6861d8a5e`. |

See the [human template and gallery migration](../oss/template-hints.md#human-action-migration) at `b6340e02ea`. The December 14 source count includes the changes committed in `754317a368`, `b6861d8a5e`, `b6340e02ea` and `2d2b2d99cb`. It found 760 callable names, down from 768. Engine motion has 230, human authoring 444, legged 16 and entity 70. Removing the four Group entries counted as templates leaves 756. The 416 registered template functions all resolve in the SDK. The 52 additional fixed presets produce **468 gallery names**. The 13 mutual records remain separate. The exposure count does not measure how many distinct algorithms run.

The same call comparison still finds wrappers whose input types carry useful restrictions. [Tripod and tetrapod](../../packages/motions/src/legged/AutoMovieMotionInvertebrate.ts) accept exactly three and four leg pairs respectively. The worm excludes the bias that the [snake](../../packages/motions/src/entity/AutoMovieMotionSnake.ts) accepts. These pairs share implementation while keeping the input contracts. Check the two forms of floor fold and the two ground defense actions the same way before consolidating more names.

### Which consumers can reach a candidate?

The pre-migration source screen at `5e178cff3f` found a possible named call path to at least one candidate for 332 of 421 template functions and 390 of 480 bindings. Of the 421, 390 reached at least one of 247 distinct public authoring functions. Of those 247, 144 reached a candidate. Across all 444 exported authoring function bodies, 238 reached a candidate. Direct SDK users can call commands outside the template paths.

The table counts each root once per row. Rows overlap. The right column counts all authoring roots, including those not reached from a template.

| Candidate and source markers | Template functions | Authoring functions |
| --- | ---: | ---: |
| 1 · `planSupport`, `prepareSupportKeySolved` | 47 | 7 |
| 2 · `prepareSupportDescent`, `prepareHumanBodyFitFit` | 50 | 12 |
| 3 · `prepareSolveHumanLimbChain`, `prepareHumanArmOvershootRoom` | 331 | 230 |
| 4 · `prepareSeededAt`, `prepareClosePreparedLimb` | 331 | 225 |
| 5 · `settleHumanSegments`, `settleHumanContext` | 0 | 0 |
| 6 · `repairHumanArmTrajectory`, `prepareHumanKeptReach`, `prepareHumanHighFive` | 190 | 54 |
| 7 · `auto-movie-motion-human-audit-tangle/prepareArm` | 284 | 85 |
| 8 · `prepareFixedHumanReachLower` | 168 | 30 |
| 9 · `prepareHumanArmFollowFollower` | 41 | 22 |
| 10 · `solve-human-performance-soft/prepareSettlement` | 0 | 0 |
| 11 · `airborneRotationPrepareTabulated`, `prepareHumanFlightRotation` | 4 | 3 |
| 12 · `AutoMovieEngineCompositionPose.prepareRelationalGoal` | 0 | 0 |
| 13 · `motion-retargeting/prepareCorrectFrame` | 0 | 0 |
| 14 · `prepareQuadrupedRidePose`, `planQuadrupedRestArchetype` | 0 | 0 |

No named route from the 90 entity and legged functions reached these markers. Zero means the screen found no edge in this direction. A performance schedules and settles actions from outside the template. The engine can bind a relational goal or retarget a clip independently. A caller can build an archetype before passing the resulting rig to a law.

Of the 89 human functions without a route, 61 still reach authoring commands. Ten entire owners have no route, namely Car (1), Expressive (3), Fencing (3), LadderTreeClimb (4), Ledge (5), Melee (6), Play (1), SeatedTransitions (6), VehicleCabin (2) and VehicleRiding (11). The other 47 functions share owners with reached functions. Check their individual paths. For example, check `Carrier.approachCart` separately from the cart's ongoing movement. It is the one local-mechanics declaration outside the markers. The other 19 still have local work even though they reach a candidate.

### Trace the missing decisions

1. Identify required outputs before constructing parts. [Authoring.prepareResult](../../packages/motions/src/authoring/AutoMovieMotionHumanAuthoring.ts) is reachable from 378 functions, but receives parts the caller already built. Pass the requested channels and their prerequisites to the producers first. Distinguish an event-only consumer from a contact reader, a pose reader and a full displayed pose. Retain all admission checks and ordered findings, even when a display channel is unused.
2. Separate shared clocks and geometry from optional fits. `Phases.sequenceResult` and [Bend.prepareArm](../../packages/motions/src/authoring/AutoMovieMotionHumanBend.ts) are reachable from 359 and 312 functions respectively. Resolve each target frame, arrival and release once. Use the same fixed shoulder, reach geometry and explicit elbow branch for compatible keys. Recompute the moving inputs when a support or partner changes. Keep the unresolved interval in [arm repair](../../packages/motions/src/internal/arm-trajectory/solver/repairHumanArmTrajectory.ts).
3. Follow callbacks through placement, [settlement](../../packages/motions/src/internal/limb-swivel/settleHumanSegments.ts) and the final reader. Record why a provisional plan is invalidated and which inputs differ. Separate the unavoidable [soft boundary restart](../../packages/motions/src/internal/soft-prop-boundary/solve-human-performance-soft/prepareSettlement.ts) after a changed anchor from repeated work on unchanged inputs.
4. Check local calculations and indirect command use before extending the coverage claim. A loop screen selected 69 of the 89 unmatched human functions and 22 of the 90 other functions. Start with carrying, seated transitions, rides and entity paths. A loop can prepare a finite list of necessary keys. Establish whether it repeats a pose or performs an independent admission before removing it.

### Reproduce the static screen

Use TypeScript 5.9.3 syntax trees for production `.ts` files under the motions, engine and archetypes source roots. Parse `PUBLIC_NAMES` and the literal `action` calls in `hand` in registration order. Use each binding's primary owner/member. Count namespace functions with bodies once per qualified name in public `authoring` files, omitting overload signatures and constants. For nonhuman roots count exported functions in public `AutoMovieMotion*` namespaces excluding Human and EntityVerdicts. Read mechanics tags on body declarations.

Walk call and constructor expressions inside each reached declaration, including nested callbacks and both branches. Follow identifier and dotted names to a same-namespace or file declaration, named import or matching public owner file. Index function bodies and variable initializers. Resolve relative modules by file, or a same-named owner or member file under the directory. Deduplicate by file and qualified declaration. Match the table's file suffixes, except for the exact member in row 12. Flag a root when a reachable `for`, `for of`, `while` or `do` body contains a call spelled with a lowercase prepare, solve, fit, search, plan or simulate prefix.

This screen cannot select the live branch. It can overcount dormant callbacks and same-name references. It misses returned closures, values passed as arguments, local aliases, object methods, computed keys, some barrels and callers outside the roots. In 418 of 421 template closures at least one call was neither resolved nor on the built-in allowlist (Math, Array, Object, Number, String, Set, Map, Error, Date, JSON, Boolean, Reflect and Symbol). This includes ordinary array methods. Trace these edges by actual consumer before treating any row as comprehensive.

## Measurement order

1. Freeze the revision, workload, event times, seed, bodies, props, runtime, hardware, worker count, concurrent load and cache state. Use the same fixture and observation boundaries for the reference and candidate. Time fixture construction, target resolution, planning, reader binding, sampling, packing and host work independently. Alternate the run order. Report the sample count, median, range, outliers and peak memory.
2. Compare output before ranking speed. Keep successes, slow completions, partial plans, refusals, timeouts and missing coverage distinct. Record the admitted interval, diagnostics in order, event poses, contacts and output at fixed times. Test exact keys, neighboring times, extrema, cuts and shuffled reads. Preserve original tolerances and independent concurrent readers.
3. Vary the number of events at fixed duration, duration at fixed events and sample rate on the same plan. Count new target reads, fits, retries, probes and allocations. A longer seek through one prepared span should require no intervening poses. For a history-dependent simulation record steps since the last saved state and memory used to bound seek cost.
4. Compare complete takes and installed SDK behavior after the batch. Measure the distribution of repeated paired differences. Keep a speed claim open when the gain is within run-to-run noise, the action changed or the workload lost coverage. Full suites run in CI. Keep the [result migration](../result-refactor-handoff.md) and [regression inventory](../issues/test-gaps.md) in the comparison.

## First comparisons

| Workload | Decision to test | Reject the change when |
| --- | --- | --- |
| Mat-work, inchworm, side plank, wide push-ups | Count distinct support goals, resolve toe and heel datums, reuse admitted fixed keys and fit only unresolved transfers. Split the [pad and heel observations](rebaseline.md#support-experiments-on-december-13). | A faster variant moves the foot through the floor, changes the support order, loses the intended weight transfer or shortens a cycle. |
| Partner touch, moving targets and carried props | Establish one event frame from the intended target path. Bind unchanged parent transforms once. Change one target, performer or event time at a time. | The two participants disagree at contact, a retimed event uses a stale frame or a reader re-enters the other actor's planner. |
| Brace, sit, scramble, lean and mount | Check the incoming pose, required sites, contact normals, support polygon, limb branch and outgoing cut. Separate a failed guide from a failed contact. | An admitted stationary endpoint hides a release collision, foot slip or missing seat event. |
| Refusals and former timeouts | Reproduce the first failing event and count actual fallback work before changing the [solver](solve-structure.md). Compare full prefixes, including later diagnostics. | An earlier termination loses a feasible fallback or changes the refusal contract. |
| Playback and attachments | Compare [prepared rig attachment](../../packages/engine/src/internal/shot-coupling/compilePreparedAttach.ts) and [root-only reads](../../packages/engine/src/internal/beat-snapshot/prepareRootTranslation.ts) under sequential playback, seeks, loops and multiple callers. | A cached sample depends on call order or a consumer rebuilds a whole pose to read one channel. |

## Solver and sampling decisions

| Source at the snapshot | Open question and acceptance check |
| --- | --- |
| [Body fit](../../packages/motions/src/internal/body-fit/prepareHumanBodyFitFit.ts) shares a session across trust retries and passes previous preparation data to the next model. | Count how often the next linearization keeps the same active rows, order, sparsity and scales. Compare cold and reused solves at contact transitions. Reject reuse that changes feasibility or misses a nearby surface. |
| [Sparse quadratic solver](../../packages/engine/src/internal/quadratic-program/prepareSparseQuadratic.ts) already reuses symbolic structure and scales changes to the linear cost. [Arm preparation](../../packages/motions/src/internal/arm-trajectory/solver/prepareHumanArmTrajectoryQuadratic.ts) separates zero and positive penalties and screens inactive rows. | Measure symbolic rebuilds, numeric factorizations and changes to bounds or cost alone. Check a changing pattern and a constant pattern against cold solves. A change to matrix values can require a new numeric factor even with identical sparsity. |
| [Arm attitude](../../packages/motions/src/internal/arm-joint-range/prepareHumanArmReachAttitude.ts) uses the generic convex problem. [Carried coupling](../../packages/motions/src/internal/assisted-transitions/placement/prepareReadHumanCarriedCouplingFit.ts) uses central differences. | Measure repeated evaluations at the actual callers. If they dominate, compare analytic derivatives against independent finite differences at interior and joint-limit inputs before changing the solver. |
| [Keyframe sampling](../../packages/engine/src/internal/keyframes/motion-sampling/prepareSampleMotion.ts) already accepts a caller-owned segment cursor. | Measure sequential playback, seeking, looping and repeated timestamps. Trace repeated rig, frame and track preparation to its first common owner. Check exact endpoints and interleaved reads from independent callers. |
| [Archetype handover](../visual/motion-visual-handover.md) and [GPU inventory](../performance/render-gpu-inventory.md) describe part skinning and rig work. | Measure rest geometry construction, per-pose transforms, skin updates and collision reads separately on a rider and a quadruped. Verify #5055 rest-geometry reuse, posture changes and independent instances before proposing a new path. |

Use closed-form geometry for directly determined contacts first. Defer solver scheduling, speculative restarts and trust-box tuning until measured residual cost warrants them. Preserve tie-breaking order and the [contact-band checks](rebaseline.md).

## Delivery and developer workloads

Profile these stages independently. A motion preparation gain does not establish a faster render, build or test run.

| Workload | Already present or measured | Remaining decision |
| --- | --- | --- |
| Website and gallery | [The profile report](../../website/build/profileReport.mts) distinguishes completed takes from missing and unsuccessful rows. | Time scene discovery, module loading, preparation, frame sampling, packing and publication separately. Preserve every fixture ID, entry point and error. Compare the same shard allocation and cache policy. |
| Asset and rig preparation | [Engine experiments](../performance/engine-cost-plan.md) cover reused body and geometry inputs. | Separate immutable rest geometry, pose-dependent transforms and per-view work. Compare multiple instances, changed attachments and independent readers against fresh construction. |
| Collision inspection #4981 | [Persistent proxy placement](../../packages/render/src/internal/collision-inspection/placePersistentProxyGeometry.ts) and [swept pairs](../../packages/render/src/internal/inspection-identity/findMotionCandidatePairs.ts) use different paths. [Earlier analysis](../performance/render-findings.md) estimated under 1 ms per layer per frame for tree work at 880 parts. | Time proxy placement, deforming envelopes and pair queries independently. The old `collision-sync` probe omitted the sweep. Compare moving and static sets with a brute-force reference and verify clone exclusions. Revisit bulk construction only if tree work dominates. |
| GPU readback #4982 | [Submission](../../packages/render/src/internal/draw-session/queueDrawSubmission.ts) and [readback](../../packages/render/src/internal/draw-session/readDrawTargetPixels.ts) already overlap work. [Two historical runs](../performance/render-gpu-inventory.md) took 121.4 s and 83.6 s for 450 frames, one sample each. | Repeat the same Chromium workload with the backend identified. Separate draw, fence, transfer and encode times. Check frame order, exact bytes, failure cleanup and peak outstanding buffers. Require a measured end-to-end gain before moving more work to GPU. |
| CLI, scaffold and bundling #5019, #5026, #5039, #5040, #5058, #5063, #5069 | [Run 48455450336](../performance/scaffold-cli-startup.md) on `ae1f44c458` measured 71.5 ms cold help and 6,643 ms starter capture, including 4,084 ms in Vite. | Compare fresh install and warm reuse for help, create, build and first capture. Check module counts, engine identity, bundle size and page startup before changing preload or chunk boundaries. |
| Test transformation | [Run 48485366953](../performance/scaffold-cli-startup.md) reported 91% transform time for Ingest and 84% for CLI. [Vitest configuration](../../config/vitest.config.ts) inlines workspace packages. | Compare transform and import cost with test execution on matched workers. Preserve discovery, source resolution, runtime identity and all assertions. Report test savings separately from product performance. |
| Audio #5034, #5042 | [Resampling](../../packages/ingest/src/internal/wave/resampleProductionAudio.ts) already reduces the rate ratio and reuses recurring phases. | Profile short clips, long mixes and uncommon rate pairs before adding tables. Check impulses, passband, alias rejection, duration, channel alignment and memory. |

## Upstream comparisons

Use these references to select comparable mechanisms. Validate each mechanism against the local contract.

| Source | Decision it informs |
| --- | --- |
| [TrajOpt trust-region SQP](https://github.com/tesseract-robotics/trajopt/blob/23335de0a6828163cebdd165dd440403a96d2dd7/trajopt_sco/src/optimizers.cpp) | Distinguish trust-box retries from penalty increases and new linearizations. |
| [Clarabel data updates](https://github.com/oxfordcontrol/Clarabel.rs/blob/b6aa0421ec818a31c7f26ada8f6cef2558c768bf/src/solver/implementations/default/data_updating.rs) | Check sparsity agreement and cost-vector scaling before reusing prepared data. |
| [Ozz sampling](https://github.com/guillaumeblanc/ozz-animation/blob/744eb9d99f606eda849acb0b1204f7a3dc20bca1/src/animation/runtime/sampling_job.cc) | Separate cursor updates, decompression and interpolation in the sample profile. |
| [FCL dynamic tree](https://github.com/flexible-collision-library/fcl/blob/ae86ecde788086110f8a4cea54ae1949df8a21d3/include/fcl/broadphase/broadphase_dynamic_AABB_tree-inl.h) and [Box2D bulk build](https://github.com/erincatto/box2d/blob/8c661469c9507d3ad6fbd2fea3f1aa71669c2fe3/src/dynamic_tree.c) | Compare a persistent refit with building a fresh tree. Box2D's partitioning is two-dimensional. |
| [Three.js asynchronous readback](https://github.com/mrdoob/three.js/blob/7817146e973c0c02deb8f854665f920e9d36a277/src/renderers/WebGLRenderer.js) | Trace pixel-pack buffers and fence completion through transfer and release. |
| [SciPy polyphase resampling](https://github.com/scipy/scipy/blob/e29dcb65a2040f04819b426a04b60d44a8f69c04/scipy/signal/_signaltools.py) | Compare reduced ratios, filter support and boundary alignment under the same signal contract. |
