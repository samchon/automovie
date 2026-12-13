# Remaining optimization work

Use [6e5eef9ea8](https://github.com/samchon/automovie/commit/6e5eef9ea8) for the source review. The [consolidated plan](plan.md) sets the development order. The [motion](../performance/motion-cost-plan.md) and [engine](../performance/engine-cost-plan.md) inventories identify the workloads. Keep the [December 12 inventory](https://github.com/samchon/automovie/blob/6e5eef9ea8/.wiki/optimization/remaining.md) as historical context.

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
