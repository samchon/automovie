# Motion cost candidates for PR #5016

## Findings at 6e5eef9ea8

Prepare the target frame and contact time first when the action determines them. In the paired gesture probe the authoring code already did so. The timed single-performer probes had no partner dependency and still spent over 93% of CPU samples inside body fitting. Recursive partner reads cannot explain those costs. The [motion plan](motion-cost-plan.md) separates confirmed work from proposed alternatives.

The following local probes ran on 2026-12-13 KST in the shared Windows checkout, Node 24.18.0, esbuild 0.28.2 bundling the TypeScript sources in memory with the engine, human and interface packages resolved to source. No product edits or local full suite were involved. The [profile job](https://github.com/samchon/automovie/actions/runs/49115520550) for this revision was in progress during research. The completed [earlier profile](https://github.com/samchon/automovie/actions/runs/49112399601) used a different revision and measurement boundary.

### Preparation of successful supports

At 22:31:15–22:31:54 use the m-average body from [standingPerformanceState](../../packages/motions/src/internal/test/motions/standingPerformanceState.ts) and a fresh motionActionContext per action. Run the left side plank with a two-second hold and two wide push-ups, in that order. Profile preparation once each with V8 at a requested interval of 2 ms. Exclude fixture and context creation. Attribute inclusive samples by source module markers in the in-memory bundle. Count the Gram function separately as self time. Each ten-second action succeeded. For each bound evaluator, the serialized values at all 121 evenly spaced times agreed with the same reads in reverse order. This is an order check on the returned data, without rendered inspection.

| Measurement | Side plank | Wide push-ups |
| --- | ---: | ---: |
| Profiled preparation elapsed ms | 14962 | 8428 |
| Total CPU samples | 8233 | 3782 |
| Body fit, inclusive | 7692 | 3521 |
| Support key solve, inclusive | 7737 | 3544 |
| Support descent, inclusive | 5500 | 2067 |
| Jacobian, inclusive | 2795 | 1292 |
| Sequential convex minimization, inclusive | 2169 | 1434 |
| Gram matrix, self | 2445 | 645 |

One profile per case cannot establish a speedup over the historical checkout. Nested counts overlap. No sample contained preparePersonAim, prepareAvailableHumanReadTime or preparePlaceDemandedHumanPerformer. Sampling can miss short calls. The fixture itself supplies no partner. The dominant cost here is solving the articulation for contact keys after their targets exist.

[Body fit](../../packages/motions/src/internal/body-fit/prepareHumanBodyFitFit.ts#L373) tries sequential convex minimization before eligible multi-contact hand recovery. Recovery restarts from the seed. [Solver parameters](../../packages/motions/src/internal/sequential-convex/HUMAN_SEQUENTIAL_CONVEX_DEFAULTS.ts) allow five penalty stages and 50 iterations per stage, plus trust-region retries. The [upstream TrajOpt loop](https://github.com/tesseract-robotics/trajopt/blob/23335de0a6828163cebdd165dd440403a96d2dd7/trajopt_sco/src/optimizers.cpp) likewise nests trust retries inside merit stages. A video curve with a prescribed feasible event can bypass general trajectory optimization. The [interior solver](../../packages/motions/src/internal/quadratic/prepareHumanQuadraticInteriorRun.ts#L426) allows 100 iterations per run. [Projected descent](../../packages/engine/src/internal/kinematics/digit-fit/prepareDescendDigitTasks.ts) has no single fixed iteration ceiling. It tests progress, feasibility and step resolution and increases damping on rejection. None of these observations demonstrates an infinite loop.

The [Gram function](../../packages/engine/src/internal/kinematics/digit-fit/gram.ts) computes m² inner products for m selected columns, each over every residual row. Symmetry permits m(m + 1)/2 products as in [BLAS DSYRK](https://github.com/Reference-LAPACK/lapack/blob/master/BLAS/SRC/dsyrk.f). Mirror the triangle when the downstream solver needs a full matrix. This saves fewer than half the products and cannot remove repeated fitting. See the [engine plan](engine-cost-plan.md) for locked columns and validation.

### Partner, target and time probes

- At 22:30:40 reproduce the [waiting performer fixture](../../packages/motions/src/internal/frame-composition/prepareAvailableHumanReadTime.test.ts) with a placed end of 4 s, an unresolved segment through 8 s and meeting cutoff 2 s. With a demand callback returning cycle, requests 7, 3, 7 return 4, 3, 4 and issue two demands. With the callback placing the second segment, requests 7, 6, 7 return 7, 6, 7 with one demand total. This demonstrates repeated requests for an unresolved dependency. The controlled callback does no recursive work and cannot measure real scene cost.
- In that same harness disable resolution and idle offsets. For a controlled moving target, hold the standing articulation, set root x in metres to the queried second and use the identity representative clock. Record each composed read made by [person aim](../../packages/motions/src/internal/human-performance-aim/prepare-human-aim-target/preparePersonAim.ts) for another subject looking at the sternum. Requests 3, 0.25, 2, 3, 3, 1, 3 made exactly one read each at 2.75, 0, 1.75, 2.75, 2.75, 0.75, 2.75 with zero demands. Returned x matched those delayed seconds. The 0.25 m offset at 1 m/s follows the [perception rule](../../packages/motions/src/internal/law/human-perception/REACTION.ts). It would be wrong for a current-time material attachment. This does not show that any failed CI take uses that aim for an attachment.
- At 22:32:28 reproduce the initiator in the [paired gesture fixture](../../packages/motions/src/internal/partner-contact/prepareHumanHighFive.test.ts) with a counting meeting callback. The one supplied meeting yielded 71 tracks and events at 0.55 and 0.67 s. Sampling 0.55, 0.67, 0, 0.55 made zero additional meeting requests. The two serialized 0.55 s reads agreed. This verifies consumption of a known event by one participant. It omits computation of the meeting and the second participant.
- At 22:34:10 invoke [arm following](../../packages/motions/src/internal/arm-contact/surface/prepareHumanArmFollowFollower.ts) directly with a right arm, start 0, ready 0.2, relaxation at 1, 10 or 60 s and end one second later. Supply an absent perception through a counting getter, throwing goal and posture callbacks, and a constant trajectory sentinel. Preparation read perception 30, 300 and 1,800 times respectively, with zero goal, posture or trajectory calls. Each sequence of five shuffled reads returned the sentinel and called the trajectory exactly five times. Zero corrections still generate intermediate frames. This proves avoidable linear setup in this branch, without showing how often it occurs in real takes.

The historical measurements and test index below retain their original revisions. A proposed fast path is not a measured improvement.

## Historical baseline

Start with successful support plans. A ten-second plan with a two-second side plank took 20.83 s to prepare. The same evaluator needed 92 ms for 121 posture reads. Sampling still rebuilt local collision geometry. These are separate costs with separate fixes.

## What was measured

The [unit job](https://github.com/samchon/automovie/actions/runs/49102592244/job/151043896162) on `e004e08984` failed. Vitest reported 3,669.07 s for motions, including 88% test execution. The sum of file durations was 6,244.398 s across parallel workers. Use the sum to rank workloads, never to predict elapsed time. The [earlier job](https://github.com/samchon/automovie/actions/runs/49071142384/job/150944737063) on `111fc6f930` reported 3,678.03 s, 2,544 files and 7,203 tests. Neither job isolates changes in inputs, coverage or host load.

| Population at e004e08984 | Count | What the measurements cover |
| --- | ---: | --- |
| Test files | 2,550 | 2,475 passed, 74 had timed failures, one failed collection before any case ran |
| Tests | 7,219 | 7,088 passed and 131 failed. Of the passes, 290 occurred in files that also failed |
| Individually timed passes | 815 | 330 took at least 1 s, including 80 in mixed files. Of the 330, 60 took at least 10 s |
| Individually timed failures | 131 | 71 took at least 1 s and 32 took at least 10 s |
| Files taking at least 1 s | 196 | 141 all green and 55 with failures. Together they account for 6,045.691 s, 96.82% of file time |
| Files taking at least 10 s | 65 | 40 all green and 25 with failures. Together they account for 5,597.605 s |
| Fully passing files | 2,475 | 2,037.351 s. The slowest 141 account for 1,843.539 s, or 90.49% of this group. Of these, 127 passed and took at least 1 s in both runs |

The 1 s threshold selects rows for the index. It is a reporting cutoff, not an acceptance limit. A green test can confirm a deliberate refusal. The 35.992 s loose-item refusal case in `handling/AutoMovieMotionHumanHandling.test.ts:1629` is one example. Separate refusal, partial playback and successful preparation before comparing times. The largest failed file alone took 2,629.567 s, 42.11% of file time. It remains in the index for accounting. Its failures do not explain slow green support plans.

### Source and callback coverage

A syntax-only TypeScript 5.9.3 scan of the in-memory Git archive at `e004e08984` parsed all 11,873 production files under `packages/motions/src` and all 2,550 test files with zero syntax diagnostics. The other 219 paths are checkout-only executable and fixture sources. Production excludes `**/*.test.ts`, `executable/` and `internal/test/`. A separate working-tree scan at `151f8acecb` included 11,883 production files and 2,557 test files during concurrent changes. The index uses the CI revision throughout.

- The production scan examined 23,919 function bodies, 81,457 calls and 3,951 loops. It followed 31,472 unambiguous same-file or relative-import call sites and inline callbacks. Time-like parameters and sampler names identified 2,873 potential roots and 7,191 reachable functions. Of these, 1,460 called a prepare, plan, solve, simulate or fit operation, 339 directly at a potential root. These are leads. A parameter called `time` can be a fixed event, and a helper named `prepare` can consume live coordinates. A second screen found 287 functions with iteration, probe, time-grid or search patterns.
- The test scan inspected 111,026 call sites and 3,147 loops. It recognized 7,111 test registration sites across all 2,550 files, including tables that expand to multiple cases. It traversed inline bodies and identifiable local helpers. Of these registrations, 6,613 linked to at least one production function and 5,278 reached another function through it. Dynamic dispatch, aliases, re-exports and callback factories can hide work. There is no one-to-one mapping between registrations and test results. The runtime count comes from Vitest.
- Each file was reconciled against CI. `internal/standing-transitions/standingTransitionsBraceForImpact.test.ts` is the sole collection failure. It has no runtime budget to apportion. The checkout scan also found new tests in `executable/cases/everydayCases`, `internal/arm-pose-planning/motionHumanArmPlannedProblem`, `internal/foot-support/prepareStandPart`, `internal/prepared-tracks/prepareHumanFootwork`, `internal/reach-placement/prepareHumanKeptReach`, `internal/floor-support/bracing/prepareBrace` and `internal/striking-actions/kick/planKick`. These have no result in the cited job.

## Preparation and sampling probes

On 2026-12-13 KST, Node 24.18.0 on a shared Windows Ryzen AI Max+ 395 ran unmodified sources bundled in memory with esbuild, Node target 24. HEAD remained `151f8acecb` with concurrent uncommitted work. Each probe loaded its bundle once before measuring. The probes are local reproductions, not timing estimates for CI. The material support and body-fit sources had no local diff when inspected. Other shared dependencies may differ between runs.

At 21:30:49–21:31:21, create one `humanFixtureBody("m-average")` and fresh `motionActionContext` per action. Exclude body and context setup. Time `AutoMovieMotionHumanMat.sidePlank` with `{hold: 2, side: "left"}`, then `pushUp` with `{count: 2, variant: "wide"}`. Both plans succeeded with two tracks and a last event at 10 s. Bind `AutoMovieMotionHumanEvaluator.prepareRead(body, plan)` once and call `read(t, [], undefined, context.entry.posture)` at 121 evenly spaced times including both endpoints. Alternate forward and reverse passes. No image rendering, full performance construction or independent test audit is in these numbers.

| Action | Plan wall ms, one run | Bind ms | First 121 reads ms | Next three passes ms | Warm median per read, ms |
| --- | ---: | ---: | ---: | --- | ---: |
| Side plank | 20829.67 | 1.97 | 112.06 | 76.29, 92.56, 91.46 | 0.756 |
| Wide push-ups | 10164.23 | 0.33 | 84.89 | 60.06, 54.40, 65.72 | 0.496 |

A separate V8 profile at 21:32:06–21:32:41 sampled every 2 ms. Side plank took 20.79 s and push-ups took 10.58 s. The matching stack counts below are inclusive, so nested rows overlap. Source attribution used bundle module boundaries. A third run at 21:33:46–21:39:56 used V8 precise function coverage with counts reset after reader binding. Coverage disables optimizations, so use that run only for counts. Each action sampled 121 times forward and 121 in reverse. Reversed and forward root-height sums agreed within 2e-14. That check does not establish equivalence of all joints.

| Stage and observation | Side plank | Wide push-ups |
| --- | ---: | ---: |
| Plan samples under `prepareHumanBodyFitFit.ts` | 9900 / 10742 | 4359 / 4755 |
| Plan samples under `prepareSupportDescent.ts` | 5816 / 10742 | 2115 / 4755 |
| Plan samples under `prepareJacobian.ts` | 3873 / 10742 | 1657 / 4755 |
| Plan calls to `prepareHumanSequentialConvexMinimise` | 29 | 23 |
| Plan calls to `prepareHumanQuadraticInteriorRun` | 1569 | 891 |
| Plan calls to `solveDirection` | 76302 | 41838 |
| Plan calls to `prepareJacobian` in the plan | 23 | 20 |
| Replay calls to the above full-body minimizer | 0 | 0 |
| Replay calls to `prepareChainFitRig` | 1144 | 1068 |
| Replay calls to `prepareHumanShapeFraming` and to `preparePhysicalShapeSegmentDistance`, each | 3078 | 0 recorded |

The full-body optimizer did not reappear in these playback samples. Limb and collision readers did. A call count alone cannot prove that two sets of inputs were identical. The local hull planes below depend only on the shape. The placed pose and the limb target can change at every read.

## Where to investigate

Paths here are relative to [the motion package](../../packages/motions/src). Line numbers refer to the reviewed source, since generated Website stack offsets differ. The first two rows have separate preparation and playback measurements. The others are source-backed leads unless a measurement is named.

| Priority and stage | Evidence and cause | Experiment and checks |
| --- | --- | --- |
| 1. Support key preparation | `exercise/AutoMovieMotionHumanMat.ts:640–678` expands entry, cycles and exit. `internal/support-contacts/planSupport.ts:271` binds the key solver. `prepareSupportStep.ts:291–353` solves swing keys. `prepareSupportKeySolved.ts:181–245` evaluates previous seeds, then fits, sometimes again without swings. `internal/body-fit/prepareHumanBodyFitFit.ts:373–387` runs sequential convex fitting, then potentially an independent descent from the seed. | Count distinct target sets and retries, including holds and repeated cycles. Use a previously admitted support when all inputs match. Try an interpolation of neighboring admitted poses as a seed. Check the actual contact and silhouette before paying for a full fit. Keep a full fallback for a changed contact or failed bound. |
| 2. Support recovery | `internal/body-fit/prepareSupportDescent.ts:32–54` routes the whole variable vector through digit descent. Each probe calls full pose merit and gathers all residuals. `internal/sequential-convex/prepareHumanSequentialConvexMinimise.ts:29,85–105` nests coefficient, model and trust retries. `internal/quadratic/prepareHumanQuadraticInteriorRun.ts:229,426` permits 100 iterations per interior solve. The cap alone does not show actual iterations. | Measure projection duplicates and count usable analytic columns. Compare the original seed, last feasible pose and best available iterate. Reuse a derivative only for the same pose, contact set and active bounds. Check failures as well as successes. |
| 3. Arm geometry during posture reads | `internal/arm-trajectory/kinematics/prepareHumanArmOvershootRoom.ts:40–87` binds neighboring shapes once but calls `framed` on placed segments. `internal/pose-clearance/prepareHumanShapeFraming.ts:19–32` rebuilds sphere and hull plane readers. `prepareHumanArmOvershoot.ts:147–156` binds segment distance inside its shape map. The side plank counts above confirm activity in the evaluator. | Split shape-local planes and distance functions from world pose. Bind them for the fixed body profile and evaluate only pose-dependent values. Count shape identities and rebuilds, including changed geometry and changing attachments. |
| 4. Live limb fitting | `internal/part-composition/compose-human-segment/prepareDisplay.ts:153–194` can refit active goals. `internal/prepared-track-sampling/prepareClosePreparedLimb.ts` selects chain branches by the current pose. The read profile contains `prepareRefitHumanPosture.ts` closures in 75/169 and 82/160 samples. This does not imply 75 or 82 calls to the factory. | Trace `prepareChainFitRig` inputs to separate fixed lengths, limits and rest axes from current parent pose, twist and endpoint. For fixed contacts compare prepared track evaluation with live fitting at contact changes and between keys. Keep the full-body and per-limb counts distinct. |
| 5. Settlement after provisional placement | [Website job](https://github.com/samchon/automovie/actions/runs/49102592263/job/151043896373) terminal 20 s profiles show `settleHumanSegments` in 86.9% of mat-work and 81.5% of core-class samples. `solveDirection` alone accounts for 16.2% and 9.9% self time respectively. `internal/limb-swivel/settleHumanSegments.ts:136,260,312–326` runs the segment preparation callback when present. `push-up-ladder` spends 82.5% inclusive in keyed support fitting. | Compare provisional and final dependencies before rebuilding. Count actual callback runs and changed anchors, references and track sets per segment. The `begun` guard already prevents repeating one segment in a settlement traversal. |
| 6. Partner motion preparation | The same Website job shows 85.9% inclusive in `repairHumanArmTrajectory` for victory-lap-low-five. `internal/reach-placement/prepareHumanKeptReach.ts:122–166` can run a first plan and two refinements. `internal/arm-trajectory/solver/repairHumanArmTrajectory.ts:35–105` examines windows with margins of two and four. | Count new knots versus repeated ones. Share unchanged trial geometry and repair only affected spans. Check approach, hold, release, side, timing and partner overlap across several bodies. |
| 7. Collider scoring | The wardrobe-change scene's final 20 s contained 14,117 samples. `scoreDirection` took 22% self time and placement through scheduling took 87.5% inclusive. `internal/collider-audit/auto-movie-motion-human-audit-tangle/prepareArm.ts:155–235,338–386` scores both directions over probes, shapes and faces. | Count surviving pairs, repeated rigid transforms and cacheable shape-local probe data. Recheck both directions and preserve exact refusal thresholds at boundaries. A terminal profile cannot apportion the entire job. |
| 8. Reach fallback preparation | `internal/reach-placement/prepareFixedHumanReachLower.ts:128–194` combines knee and pitch candidates, then checks leg tracks at authored times and an audit grid for candidates with a held wrist. | Count rejected candidates by stage. Derive geometric reach bounds before generating entire tracks. Check contact changes and extrema first. A coarse approximation must not silently admit a foot slide or discard a feasible pose. |
| 9. Tracked arm correction table | `internal/arm-trajectory/humanArmCarryCarried.ts:355` prepares a follower for tracked spans. `internal/arm-contact/surface/prepareHumanArmFollowFollower.ts:112,139,185,199,229–261` generates up to 30 corrections per second and scans the plan for pace when correction starts. Samples blend adjacent corrections. With no perception and zero correction the early branch keeps emitting zeros until relaxation. | Prove how often the zero case occurs before specializing it. Test bypassing the table there. Else compare event knots and adaptive interpolation with the full grid and retain the measured error bound. |
| 10. Soft props | `internal/human-performance-reading/prepareHumanPerformance.ts:202–217` solves declared soft props before display. `internal/soft-prop-boundary/solve-human-performance-soft/prepareSettlement.ts:64–106` stores step arrays and may restart when preparation requests an earlier step. `internal/soft-prop-display/prepareHumanSoftTrajectorySample.ts:8–13` selects adjacent steps and interpolates. | Count actual active steps, pre-roll, repeated prefixes and bytes retained per prop. No restart from zero occurs in this display reader. Check grip changes and independent hand-load reads before reducing stored keys. |

Two reported repeat preparations were already changing in the shared checkout. On the CI baseline, `internal/grip/gripPrepareAt.ts:38–57` bound finger closure inside the time reader. In the local revision the rigid grip closes in prop space once. A 21:42:04 KST probe of the moving cycling helmet with default and explicit power grips returned 6/6 successful reads per grip and zero post-binding skeleton getter reads. `internal/human-gesture/prepareGestureTouch.ts` now binds the chosen trunk region before reading the live posture. The latter was verified by source only. Neither local change is proven by the cited CI job.

### How the reference implementations apply

- [ozz-animation runtime](https://github.com/guillaumeblanc/ozz-animation/blob/744eb9d/src/animation/runtime/sampling_job.cc#L393-L459) updates compressed key data and interpolates translations and scales linearly and rotations by normalized interpolation. Its [offline optimizer](https://github.com/guillaumeblanc/ozz-animation/blob/744eb9d/src/animation/offline/animation_optimizer.cc#L264-L280) removes keys subject to hierarchy-aware tolerances. Compare key reduction and weighted sampling on free spans. Keep authored event times, contact changes and velocity continuity. The source does not establish that interpolation across contact changes is accurate.
- [three.js Interpolant](https://github.com/mrdoob/three.js/blob/7817146e973c0c02deb8f854665f920e9d36a277/src/math/Interpolant.js#L87-L235) uses nearby key scans with a binary-search fallback. Search only prepared immutable key data. A cursor owned by that library does not justify shared hidden state in a motion reader.
- [Ceres line search](https://github.com/ceres-solver/ceres-solver/blob/85331393dc0dff09f6fb9903ab0c4bfa3e134b01/internal/ceres/line_search_minimizer.cc#L317-L334) retains a valid gradient at the chosen point. `prepareHumanBodyFitFit.ts:361–368` already reuses linearization for a changed penalty at the same evaluation. The next target is how often fitting is invoked and which duplicate probes remain. A slow result cannot establish that the author ignored or misread a reference.

### How to test a change

Keep case, seed, body, runtime, worker count and host fixed. Alternate baseline and candidate runs after warmup. Report medians and ranges separately for fixture setup, binding, plan, final settlement, 121 forward and reversed reads, shuffled reads and test assertions. Measure at multiple clip durations, repetitions and actor counts. Include rejected and borderline plans. Record retained memory, key count, solve count and fallback count. For interpolated motion compare visible paths, rates, cue times and contact error at extrema, between knots and at both sides of cuts. Keep the existing [film bounds](../../.agents/skills/motion/laws/verification.md), replay determinism, refusal details and admitted duration. Only CI runs complete suites.

## Reading the test cost

These cases show why a slow test and a slow sample are different observations. The index below retains all green and mixed files above the reporting cutoff.

| Passing case at e004e08984 | CI ms | What its callback does | First comparison |
| --- | ---: | --- | --- |
| Base L2075, consecutive tree climbs | 101166 | Creates a body and a tree, prepares a two-action performance and checks branch supports and world contacts | Time each climb, settlement and the pose checks separately |
| Mat L386, push-up variants | 67766 | Creates one body, prepares four variants, then reads cue times without a playback loop | Compare distinct support key and recovery counts per variant |
| Handling, selective set-down | 65062 | Prepares the take, binds hand and foot readers, checks selected instants and relative placement | Separate stance search and grip preparation from the contact probes |
| Mat L406, both side planks | 64503 | Reuses a body, prepares two sides and reads event and contact metadata | Compare side and repeated key costs. The 20.83 s local run covers the left side only |
| Reach L5867, seated sock | 51206 | Builds a seated reference and a garment transfer with placement checks | Isolate the reference, garment route search and final fit |
| Vehicle entry, get-in | 43310 | Builds three performances for different aperture heights, then reads a hand twice per step near one event at 96 Hz | Time the accepted and rejected openings separately before optimizing 20 bone reads |
| Floor, inchworm | 39169 | Checks a cycle's pose sequence and rejects zero cycles | Compare the accepted support sequence with the parameter refusal |
| Named vault, two hands | 30324 and 28523 | Checks placed bones, body intersections, rigid distances and holds at multiple times | Record planning, pose reads and the test's nested geometry loops independently |

### Cases with no individual duration

For each file subtract every printed case duration from its reported duration. This residual includes setup and rounding. Two fully timed files differed by 1 ms in the opposite direction. Treat a residual as a shared budget, never an individual latency. The 6,273 passes without separate times span 2,373 files. Their residuals sum to 198.259 s. In 1,839 files containing 4,977 such passes, each file had less than 100 ms left. Another 523 files containing 1,203 such passes had 100–999 ms left. The remaining 11 files contain 93 such passes and account for 18.400 s. The table covers all eleven.

| File stem | Residual ms | Passes sharing it | Callback and production work to separate |
| --- | ---: | ---: | --- |
| AutoMovieMotionHumanCustody | 3817 | 18 | Hand frames, carry initialization, relative transforms and held prop checks. Compare a prepared hand with a complete take |
| AutoMovieMotionHumanBase | 2817 | 13 | Body creation, stance preparation, evaluator binding and bone reads. The separately timed tree climb is already subtracted |
| AutoMovieMotionHumanGrip | 1693 | 7 | Shape selection and digit closure versus a rigid change of frame |
| prepareHumanLimbTrackResult | 1499 | 8 | `motionHumanBody`, resting wrist and elbow preparation, limb fitting and refusal paths |
| AutoMovieMotionHumanTrunk | 1347 | 6 | Body and display setup, posture reads, clearance checks and composition |
| AutoMovieMotionHumanPhases | 1253 | 7 | New bodies, speed-bound replans and loops over phase progress |
| readHumanMeetingWaitSecond | 1238 | 7 | Each context builds a body. The explicit-delay case needs only a placed action, its event and the offset |
| prepareHumanGripCandidatesOf | 1236 | 6 | The first test declaration expands across two bodies and two sides. Compare body setup with turn, tilt and closure choices |
| bearingBear | 1233 | 7 | Fresh contexts and bearing contacts, with bone preparation on selected paths |
| prepareHumanMeetingShare | 1170 | 7 | Fresh contexts and role callbacks. Compare command routing with geometry setup |
| preparePaceHumanMotion | 1097 | 7 | The fixture builds a full body for scripted tempo and retry sequences. Count real and scripted planner runs separately |

For `internal/meeting-timing/readHumanMeetingWaitSecond.test.ts:60`, a 21:42:04–21:42:05 KST probe at `151f8acecb` used the same host, one preliminary body and seven fresh `m-average` bodies. Median wall time for body creation was 108.34 ms (95.19–158.82), context binding 3.84 ms (3.01–14.20) and 10,000 successful explicit-delay calls 1.76 ms (0.82–10.63). The partner starts at 2 s, the contact is at 0.4 s, delay is 0.25 s and offset is 1.5 s. Each batch returned a sum within 2e-9 of 11,500 s. This favors a smaller test fixture where no body geometry is read. The other six cases were inspected in source, not independently timed. Do not extrapolate this fixture cost to every file.

## Candidate index

Paths omit `packages/motions/src/` and `.test.ts`. The rows include all 196 files at or above 1,000 ms in the current job. The other 2,353 timed files total 198.707 s. Earlier ms uses the same path in the previous job, with `n/a` for a new file. Peak is the longest individually timed pass in ms. Residual gives ms shared by the indicated number of untimed successes. A dash means no such cases. The last column lists all 330 timed passes at or above 1 s, ordered by cost within each file. A unique normalized title prefix of up to 60 characters links 292 to their registration line. The other 38 use the parameter tables, full titles and enclosing suite names in the job log. Repeated line numbers identify different inputs at the same registration.

Flags show syntax in test callbacks and identifiable same-file helpers. F marks a fixture-named call, L a loop, P a performance or play call, R a read-like call inside a loop, A an audit, collision, distance or check-like name, B a build, fit or preparation-like call inside a loop and S a static path to a support, body, arm, optimizer, swivel, kinematics, reach or performance module. They signal where to inspect. A missing flag cannot rule out work behind a callback. Keep assertions and frame coverage intact.

| File | Pass | Fail | CI ms | Earlier ms | Pass ≥1s | Peak | Residual ms / cases | Flags | Passing registration / ms |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- | --- | --- |
| `authoring/AutoMovieMotionHumanWeaponStageBlade` | 1 | 10 | 2629567 | 2416629 | 1 | 10343 | - | FS | L141/10343 |
| `authoring/AutoMovieMotionHumanReach` | 32 | 6 | 306060 | 332579 | 16 | 51206 | - | FLPRABS | L5867/51206, L5315/19377, L6488/19212, L4212/18122, L1507/14497, L2242/11869, L171/9134, L304/7107, L4483/5448, L5467/3766, L2633/2897, L3264/1556, L3521/1537, L143/1310, L4945/1142, L748/1064 |
| `authoring/AutoMovieMotionHumanBase` | 54 | 0 | 275692 | 318166 | 24 | 101166 | 2817 / 13 | FLPRABS | L2075/101166, L6099/26938, L1074/20868, L880/13349, L8137/12199, L1772/10652, L1830/10209, L3959/8282, L6992/8025, L7962/7292, L1540/6962, L4941/5792, L1720/4774, L6398/4726, L1583/3890, L501/3684, L412/3060, L156/2408, L3561/2141, L1284/2045, L5686/1694, L4695/1601, L4515/1469, L2907/1122 |
| `exercise/AutoMovieMotionHumanMat` | 18 | 0 | 256297 | 275198 | 14 | 67766 | 192 / 1 | FLRABS | L386/67766, L406/64503, L440/23605, L292/18358, L102/18162, L152/16321, L141/7635, L284/7020, L242/5915, L273/5490, L265/4970, L233/4959, L255/4928, L218/4867 |
| `handling/AutoMovieMotionHumanHandling` | 11 | 0 | 127980 | 625383 | 10 | 65062 | 267 / 1 | FLPRABS | L1368/65062, L1629/35992, L1675/8840, L532/6144, L964/3234, L1773/2299, L766/2057, L1114/1912, L1725/1120, L567/1053 |
| `sport/AutoMovieMotionHumanThrowing` | 8 | 2 | 108597 | 121366 | 1 | 1564 | - | FLPRABS | L256/1564 |
| `dressing/AutoMovieMotionHumanWardrobe` | 12 | 1 | 107875 | 102598 | 4 | 22064 | - | FLBS | L700/22064, L547/8794, L795/3972, L358/1274 |
| `sport/AutoMovieMotionHumanCourt` | 8 | 2 | 99005 | 107369 | 4 | 15131 | - | FLPRABS | L710/15131, L300/6726, L1089/6639, L201/4184 |
| `striking/AutoMovieMotionHumanFencing` | 1 | 3 | 83500 | 87603 | 1 | 4352 | - | FS | L119/4352 |
| `internal/collider-placement/prepareHumanColliderPlacement` | 0 | 1 | 82664 | 90974 | 0 | n/a | - | FLABS | - |
| `internal/footwear/prepareHumanReachFootwear` | 0 | 1 | 77863 | 77944 | 0 | n/a | - | FLRBS | - |
| `floor/AutoMovieMotionHumanFloor` | 6 | 1 | 64806 | 69577 | 3 | 39169 | - | FLRBS | L76/39169, L37/18119, L95/3468 |
| `locomotion/AutoMovieMotionHumanGait` | 15 | 0 | 63868 | 81569 | 10 | 23482 | 303 / 1 | FLPRABS | L103/23482, L343/17486, L324/4857, L49/3026, L147/2850, L869/2730, L255/1777, L274/1623, L610/1548, L305/1386 |
| `touch/AutoMovieMotionHumanTouch` | 10 | 0 | 61889 | 63961 | 6 | 17772 | 286 / 1 | FLPRAB | L459/17772, L441/16289, L459/11947, L45/8594, L404/3168, L621/2046 |
| `internal/body-kinematics/preparePlanNamedVault` | 2 | 0 | 58848 | n/a | 2 | 30324 | - | LRAS | L65/30324, L65/28523 |
| `striking/AutoMovieMotionHumanStageFight` | 2 | 4 | 58513 | 59812 | 0 | 4 | - | FLS | - |
| `everyday/AutoMovieMotionHumanFace` | 0 | 8 | 56252 | 55373 | 0 | n/a | - | FLABS | - |
| `internal/rider-placement/mount-transfers/prepareMountHang` | 3 | 3 | 46044 | 52734 | 1 | 3793 | - | FLBS | L292/3793 |
| `everyday/AutoMovieMotionHumanSeatedTransitions` | 6 | 0 | 43463 | 43341 | 5 | 12159 | 173 / 1 | FLPRABS | L133/12159, L182/10750, L451/9180, L285/6955, L251/4246 |
| `internal/vehicle-transfers/humanTravelCarGetIn` | 1 | 0 | 43310 | 42772 | 1 | 43310 | - | FLP | L68/43310 |
| `authoring/AutoMovieMotionHumanGrip` | 18 | 0 | 42595 | 45711 | 7 | 14355 | 1693 / 7 | FLPRABS | L823/14355, L1029/12547, L1489/3693, L1714/3524, L1815/2877, L1890/1234, L1360/1006 |
| `grappling/AutoMovieMotionHumanGrappling` | 10 | 2 | 39756 | 45447 | 1 | 1199 | - | LPRS | L278/1199 |
| `authoring/AutoMovieMotionHumanMeeting` | 16 | 3 | 38442 | 33321 | 5 | 15975 | - | FLRABS | L722/15975, L417/5346, L1272/4542, L87/2322, L1081/1387 |
| `internal/floor/floorCrawl` | 3 | 0 | 34000 | 34566 | 2 | 17134 | - | FS | L37/17134, L19/16473 |
| `sport/AutoMovieMotionHumanSport` | 20 | 3 | 33797 | 78185 | 5 | 7471 | - | FLPRABS | L102/7471, L65/6933, L1080/4947, L1068/3322, L904/1286 |
| `internal/nonhuman-locomotion/legged-motion/move` | 7 | 0 | 33539 | 34570 | 7 | 10600 | - | FLRAB | L1069/10600, L951/6083, L240/5087, L1385/4286, L35/3061, L801/2535, L685/1887 |
| `exercise/AutoMovieMotionHumanApparatus` | 11 | 1 | 33155 | 40113 | 2 | 1766 | - | FLRABS | L189/1766, L577/1355 |
| `exercise/AutoMovieMotionHumanMatCircuit` | 0 | 1 | 31538 | 31857 | 0 | n/a | - | FS | - |
| `perform/AutoMovieMotionHumanPerformance` | 50 | 1 | 31510 | 36448 | 7 | 2201 | - | FLPRABS | L171/2201, L2490/2142, L1284/1642, L697/1542, L7646/1340, L4714/1338, L215/1210 |
| `affordance/AutoMovieMotionHumanAffordance` | 0 | 2 | 31029 | 22702 | 0 | n/a | - | FLPRS | - |
| `authoring/AutoMovieMotionHumanStep` | 23 | 0 | 28702 | 34879 | 8 | 8561 | 967 / 4 | FLPRABS | L2265/8561, L3722/3200, L2671/3068, L3116/1754, L3381/1666, L186/1353, L1043/1197, L2968/1066 |
| `internal/rope/rope-support/upright` | 2 | 0 | 28169 | 24928 | 2 | 17334 | - | FLBS | L63/17334, L40/10833 |
| `locomotion/AutoMovieMotionHumanGaitTransitions` | 3 | 0 | 27070 | 29735 | 3 | 14883 | - | FLPRABS | L43/14883, L43/9799, L143/2387 |
| `authoring/AutoMovieMotionHumanTrace` | 6 | 0 | 24904 | 25483 | 4 | 16743 | - | FLRABS | L467/16743, L762/3359, L604/2184, L113/1685 |
| `internal/affordance/affordanceOperate` | 6 | 0 | 24793 | 25823 | 6 | 18132 | - | FLS | L117/18132, L141/1893, L84/1200, L69/1195, L77/1194, L62/1178 |
| `internal/gesture/gesturePrepareStroke` | 10 | 0 | 22945 | 23875 | 10 | 2897 | - | FLRAS | L98/2897, L82/2872, L126/2824, L126/2708, L82/2480, L98/2365, L110/2083, L110/2005, L82/1359, L82/1349 |
| `authoring/AutoMovieMotionHumanHand` | 21 | 0 | 21986 | 33148 | 3 | 9157 | 958 / 5 | FLPRABS | L4066/9157, L554/3419, L2582/1835 |
| `authoring/AutoMovieMotionHumanCustody` | 29 | 0 | 20443 | 26978 | 4 | 7396 | 3817 / 18 | FLPRABS | L1013/7396, L734/2607, L4620/2220, L3629/1215 |
| `internal/floor/floorGetUp` | 1 | 0 | 20198 | 21370 | 1 | 20197 | - | FS | L17/20197 |
| `climbing/AutoMovieMotionHumanLadderTreeClimb` | 3 | 0 | 20005 | 20149 | 2 | 13408 | 196 / 1 | FLB | L40/13408, L299/6401 |
| `internal/footwear/prepareWardrobeFootHeldArm` | 1 | 0 | 19855 | 22650 | 1 | 19854 | - | FAS | L23/19854 |
| `internal/striking-actions/prepareHumanStrikeDefend` | 7 | 1 | 19269 | 19963 | 4 | 4405 | - | LPRABS | L284/4405, L141/2763, L332/1814, L314/1396 |
| `internal/performance-cues/readPlayedHumanActionEvents` | 3 | 0 | 19250 | 18147 | 1 | 18787 | 463 / 2 | FLPR | L210/18787 |
| `internal/tasks/wipe` | 7 | 3 | 19128 | 19616 | 5 | 2310 | - | FAS | L90/2310, L42/2216, L142/1720, L42/1606, L120/1018 |
| `authoring/AutoMovieMotionHumanBaseCarEntry` | 2 | 0 | 18618 | 17823 | 2 | 9322 | - | FLRS | L81/9322, L67/9295 |
| `internal/workout-planning/prepareStandingExercise` | 10 | 0 | 18074 | 19087 | 4 | 5505 | 687 / 3 | LRABS | L303/5505, L215/4436, L241/3364, L334/1950 |
| `everyday/AutoMovieMotionHumanEveryday` | 6 | 1 | 16376 | 20363 | 2 | 10039 | - | FLPRABS | L397/10039, L449/4126 |
| `authoring/AutoMovieMotionHumanBearing` | 4 | 0 | 15819 | 15839 | 1 | 15158 | 349 / 2 | FLAS | L974/15158 |
| `terrain/AutoMovieMotionHumanTerrain` | 4 | 0 | 15389 | 17294 | 2 | 10862 | 163 / 1 | FLRABS | L507/10862, L84/3729 |
| `internal/ladder-tree-climb/climbCourse` | 2 | 0 | 14802 | 16261 | 1 | 14608 | 194 / 1 | F | L50/14608 |
| `internal/everyday/everydayGesture` | 4 | 0 | 14433 | 14428 | 3 | 10499 | 143 / 1 | FLS | L76/10499, L67/1897, L60/1894 |
| `internal/rider-placement/mount-transfers/HumanMountOnPlan` | 0 | 1 | 14320 | 15624 | 0 | n/a | - | FPS | - |
| `climbing/AutoMovieMotionHumanLedge` | 1 | 0 | 13495 | 13454 | 1 | 13495 | - | FLABS | L164/13495 |
| `exercise/AutoMovieMotionHumanBar` | 5 | 1 | 12897 | 12533 | 4 | 5096 | - | FLRABS | L135/5096, L212/4237, L195/1935, L226/1062 |
| `authoring/AutoMovieMotionHumanFoot` | 2 | 0 | 12874 | 12980 | 1 | 12617 | 257 / 1 | FLPRABS | L1138/12617 |
| `carrier/AutoMovieMotionHumanVehicleRiding` | 3 | 0 | 12407 | 13151 | 1 | 12405 | 2 / 2 | FLRABS | L361/12405 |
| `audit/AutoMovieMotionEntityVerdicts` | 1 | 0 | 12194 | 13799 | 1 | 12194 | - | FA | L46/12194 |
| `internal/grasp/motionHumanGripChoice` | 4 | 0 | 12164 | 10108 | 2 | 7630 | 281 / 1 | FLPRABS | L192/7630, L160/3874 |
| `reaction/AutoMovieMotionHumanReaction` | 8 | 0 | 11822 | 10105 | 5 | 3936 | 615 / 3 | FLPBS | L380/3936, L482/3150, L81/1660, L81/1425, L45/1036 |
| `internal/arm-trajectory/human-arm-trajectory/solve` | 10 | 0 | 11417 | 10741 | 2 | 5240 | 572 / 3 | LRABS | L362/5240, L558/2423 |
| `internal/rope/prepareRopeFastSlide` | 2 | 0 | 11390 | 12461 | 2 | 5719 | - | FS | L119/5719, L59/5671 |
| `authoring/AutoMovieMotionHumanBaseSeatedRide` | 5 | 0 | 10415 | 10460 | 2 | 5119 | 519 / 3 | F | L68/5119, L129/4777 |
| `firearm/AutoMovieMotionHumanFirearm` | 5 | 2 | 10273 | 7635 | 0 | 514 | - | FLRABS | - |
| `authoring/AutoMovieMotionHumanGroup` | 7 | 0 | 10193 | 11044 | 2 | 7934 | 726 / 4 | FLPRABS | L56/7934, L239/1089 |
| `internal/seated-transitions/seatedTransitionsCrossAnkleOverKnee` | 3 | 0 | 10062 | 11131 | 3 | 3883 | - | FLS | L28/3883, L28/3724, L59/2454 |
| `handling/AutoMovieMotionHumanHandlingDraw` | 0 | 1 | 9973 | 9711 | 0 | n/a | - | FPA | - |
| `scene/AutoMovieMotionHumanScene` | 5 | 0 | 9798 | 11146 | 2 | 7147 | 2 / 1 | FLPA | L317/7147, L200/1175 |
| `authoring/AutoMovieMotionHumanFlight` | 13 | 0 | 9394 | 8838 | 3 | 2424 | 288 / 1 | FLPRAS | L2958/2424, L1290/1599, L1874/1288 |
| `internal/mobility-aids/support-steps/HumanAidWalk` | 1 | 1 | 9376 | 9614 | 0 | 1 | - | FLBS | - |
| `internal/racket-stroke/courtStroke` | 2 | 1 | 9065 | 9739 | 1 | 3301 | - | FS | L56/3301 |
| `carrier/AutoMovieMotionHumanCar` | 2 | 0 | 8758 | 8339 | 1 | 8642 | 116 / 1 | FLS | L111/8642 |
| `handling/AutoMovieMotionHumanExchange` | 7 | 0 | 8720 | 8713 | 4 | 2231 | 519 / 2 | FLPRABS | L293/2231, L179/2057, L247/1918, L284/1156 |
| `body/AutoMovieMotionHumanBody` | 16 | 0 | 8535 | 8710 | 3 | 3452 | 493 / 9 | FLABS | L3507/3452, L3531/1613, L2048/1339 |
| `internal/face-gestures/mimedHandToFacePhone` | 2 | 1 | 8346 | 7195 | 1 | 3191 | - | FLAS | L90/3191 |
| `handling/AutoMovieMotionHumanToolUse` | 3 | 0 | 8179 | 9556 | 1 | 7442 | 192 / 1 | FLRABS | L167/7442 |
| `everyday/AutoMovieMotionHumanNonContactCuts` | 0 | 1 | 8168 | 9128 | 0 | n/a | - | FLPRABS | - |
| `internal/floor-support/kneeling/planKneel` | 11 | 1 | 7627 | 9145 | 1 | 2066 | - | FLRABS | L132/2066 |
| `internal/sprint-start/prepareSprintStart` | 5 | 0 | 7433 | 7670 | 1 | 5466 | 198 / 1 | FLBS | L142/5466 |
| `internal/human-expression/planHumanCry` | 1 | 2 | 7071 | 3892 | 0 | 178 | - | FLS | - |
| `internal/rest-placement/restGoal` | 8 | 0 | 6984 | 6917 | 4 | 2070 | 2 / 3 | FLPRABS | L116/2070, L116/1885, L98/1289, L98/1214 |
| `striking/AutoMovieMotionHumanStrikeRows` | 1 | 0 | 6954 | 6794 | 1 | 6953 | - | FL | L76/6953 |
| `internal/mobility-aids/support-steps/humanAidWalkGripFit` | 1 | 0 | 6927 | 6779 | 1 | 6926 | - | FS | L17/6926 |
| `internal/kiss/prepareHumanKissAction` | 3 | 2 | 6917 | 8472 | 2 | 1513 | - | FS | L121/1513, L115/1241 |
| `exercise/AutoMovieMotionHumanGymMachine` | 0 | 1 | 6573 | 28622 | 0 | n/a | - | FLS | - |
| `perform/AutoMovieMotionHumanStyle` | 7 | 1 | 6188 | 7861 | 0 | 680 | - | FLPRS | - |
| `grappling/AutoMovieMotionHumanHostage` | 2 | 1 | 6059 | 5773 | 1 | 4911 | - | FPAS | L64/4911 |
| `internal/everyday/everydayBrace` | 0 | 6 | 5686 | 6773 | 0 | n/a | - | FLS | - |
| `internal/floor/floorLieDown` | 5 | 0 | 5672 | 4693 | 3 | 1667 | - | FLRS | L112/1667, L76/1272, L43/1207 |
| `internal/pickup/pickUpMoving` | 1 | 0 | 5555 | 3865 | 1 | 5554 | - | FLB | L30/5554 |
| `internal/rope/prepareRopeRappel` | 1 | 0 | 5537 | 4743 | 1 | 5535 | - | FS | L43/5535 |
| `internal/vehicle-cabin/vehicleCabinDrive` | 1 | 0 | 5365 | 6194 | 1 | 5365 | - | FLRBS | L33/5365 |
| `internal/lap-support/prepareBaseLap` | 1 | 0 | 5275 | 5446 | 1 | 5273 | - | FS | L44/5273 |
| `authoring/AutoMovieMotionHumanIntercept` | 3 | 1 | 5220 | 6057 | 0 | 350 | - | FLRABS | - |
| `internal/seated-transitions/prepareSeatedShift` | 1 | 0 | 5125 | 5034 | 1 | 5125 | - | FLRBS | L30/5125 |
| `locomotion/AutoMovieMotionHumanLocomotion` | 3 | 0 | 5074 | 5450 | 2 | 2280 | - | FLRBS | L899/2280, L210/2272 |
| `touch/AutoMovieMotionHumanArmWrestle` | 2 | 1 | 5026 | 5188 | 1 | 1990 | - | FLS | L120/1990 |
| `exercise/AutoMovieMotionHumanWorkout` | 7 | 1 | 5015 | 5078 | 1 | 2562 | - | FLBS | L651/2562 |
| `internal/seated-transitions/seatedTransitionsRise` | 2 | 0 | 4766 | 5738 | 1 | 4639 | 127 / 1 | FS | L37/4639 |
| `entity/AutoMovieMotionAnimalDraft` | 1 | 0 | 4466 | 3824 | 1 | 4465 | - | FLRB | L29/4465 |
| `internal/rest-placement/rest` | 2 | 1 | 4400 | 4381 | 0 | 889 | - | FLPRABS | - |
| `everyday/AutoMovieMotionHumanStandingTransitions` | 2 | 1 | 4399 | 5745 | 2 | 1752 | - | FLBS | L48/1752, L95/1736 |
| `internal/seated-transitions/seatedTransitionsSit` | 2 | 0 | 4284 | 4095 | 1 | 4280 | 4 / 1 | - | L19/4280 |
| `carrier/AutoMovieMotionHumanVehicleRidingSeated` | 1 | 0 | 4276 | 4172 | 1 | 4275 | - | FLS | L54/4275 |
| `internal/footwear/prepareWardrobeFootSupport` | 1 | 0 | 4214 | 5487 | 1 | 4214 | - | FLRABS | L82/4214 |
| `internal/seated-transitions/seatedTransitionsSeatedHeelBounce` | 1 | 0 | 4120 | 4730 | 1 | 4119 | - | FLS | L34/4119 |
| `authoring/AutoMovieMotionHumanVariation` | 7 | 0 | 4084 | 4958 | 1 | 1233 | 443 / 3 | FLRS | L465/1233 |
| `internal/footwear/prepareWardrobeFootSeat` | 1 | 0 | 4037 | 5240 | 1 | 4035 | - | FS | L12/4035 |
| `internal/everyday/everydayTypeText` | 4 | 0 | 3887 | 3998 | 3 | 1210 | - | FLBS | L133/1210, L123/1086, L127/1054 |
| `authoring/AutoMovieMotionHumanGesture` | 3 | 1 | 3782 | 3652 | 1 | 2367 | - | FLPRAS | L631/2367 |
| `internal/floor/floorCrawlDown` | 3 | 0 | 3782 | 4343 | 3 | 1560 | - | FLS | L66/1560, L26/1151, L52/1069 |
| `internal/ledge/ascend` | 0 | 1 | 3742 | 4209 | 0 | n/a | - | LRAS | - |
| `exercise/AutoMovieMotionHumanStretching` | 4 | 2 | 3693 | 3272 | 1 | 1458 | - | FLRBS | L101/1458 |
| `internal/base/basePrepareSeating` | 0 | 1 | 3645 | n/a | 0 | n/a | - | FS | - |
| `internal/arm-trajectory/clearance/prepareHumanArmMotionCoverage` | 1 | 0 | 3576 | 4024 | 1 | 3576 | - | FLRAS | L56/3576 |
| `everyday/AutoMovieMotionHumanExpression` | 0 | 1 | 3495 | 2445 | 0 | n/a | - | FLRABS | - |
| `internal/human-performance-reading/prepareHumanPerformanceHand` | 2 | 0 | 3330 | 2566 | 1 | 3027 | - | LRS | L22/3027 |
| `authoring/AutoMovieMotionHumanStepUnsteady` | 4 | 0 | 3304 | 3670 | 0 | 942 | - | FS | - |
| `internal/motion-vocabulary/choreography/HumanCover` | 1 | 0 | 3220 | 3563 | 1 | 3219 | - | FP | L39/3219 |
| `exercise/AutoMovieMotionHumanFloorStretch` | 1 | 1 | 3196 | 3592 | 0 | 198 | - | FLBS | - |
| `sport/AutoMovieMotionHumanSwimming` | 3 | 0 | 3188 | 2819 | 1 | 2769 | 419 / 2 | FLPRABS | L66/2769 |
| `internal/workout-planning/prepareStandingWorkout` | 3 | 0 | 3129 | 3499 | 1 | 1999 | - | S | L64/1999 |
| `internal/dance-choreography/prepareWorkoutDance` | 3 | 0 | 2961 | 2929 | 1 | 1956 | 148 / 1 | FLS | L35/1956 |
| `internal/lap-support/planSitOnLap` | 2 | 0 | 2846 | 8468 | 1 | 2656 | 190 / 1 | FS | L33/2656 |
| `internal/body-fit/fitAuthoredHumanPose` | 5 | 0 | 2840 | 3409 | 1 | 2261 | 97 / 3 | LABS | L171/2261 |
| `internal/meeting-contacts/motionHumanMeetingKind` | 3 | 0 | 2804 | 2435 | 1 | 2652 | 152 / 2 | FS | L139/2652 |
| `internal/arm-trajectory/solver/HumanArmTrajectoryContactContinuation` | 1 | 0 | 2674 | 2820 | 1 | 2673 | - | FS | L22/2673 |
| `sport/AutoMovieMotionHumanGymnastics` | 0 | 1 | 2671 | 3126 | 0 | n/a | - | FLPS | - |
| `audit/initialPropCustody` | 1 | 0 | 2642 | 2403 | 1 | 2641 | - | FLPAB | L136/2641 |
| `internal/coupled-choreography/humanCoupledSupportWalk` | 1 | 1 | 2631 | 3246 | 0 | 190 | - | FLPRAS | - |
| `internal/touch-contact/prepare-human-touch-action/act` | 7 | 0 | 2594 | 2851 | 1 | 1374 | 842 / 5 | FPS | L179/1374 |
| `authoring/AutoMovieMotionHumanTrunk` | 9 | 0 | 2519 | 2618 | 0 | 503 | 1347 / 6 | FLRABS | - |
| `internal/walk-step-schedule/planWalkSteps` | 1 | 0 | 2498 | 2536 | 1 | 2498 | - | FLPABS | L283/2498 |
| `tasks/AutoMovieMotionHumanUtensilTasks` | 6 | 0 | 2465 | 2604 | 1 | 1175 | 591 / 4 | FLABS | L249/1175 |
| `internal/performance-schedule/prepareHumanScheduleAlignment` | 2 | 0 | 2457 | 1946 | 2 | 1357 | - | FLS | L23/1357, L23/1098 |
| `music/AutoMovieMotionHumanMusic` | 2 | 0 | 2412 | 2591 | 1 | 2103 | - | FLABS | L66/2103 |
| `internal/action-placement/preparePlaceHumanIntent` | 4 | 0 | 2372 | 3733 | 0 | 730 | - | FLRAS | - |
| `internal/striking-actions/prepareHumanStrikePunch` | 3 | 0 | 2258 | 2187 | 1 | 1564 | 230 / 1 | LS | L125/1564 |
| `authoring/AutoMovieMotionHumanWarp` | 2 | 0 | 2256 | 2800 | 2 | 1215 | - | FLAS | L94/1215, L453/1040 |
| `internal/jump/planJump` | 4 | 0 | 2230 | 2335 | 1 | 1308 | 425 / 2 | S | L70/1308 |
| `internal/rope/prepareMonkeyTraverseEntry` | 0 | 1 | 2191 | 2184 | 0 | n/a | - | FS | - |
| `internal/human-reaction/balance/stagger/prepareStagger` | 2 | 0 | 2170 | 3163 | 1 | 1444 | - | FS | L28/1444 |
| `striking/AutoMovieMotionHumanStrike` | 5 | 0 | 2110 | 1766 | 0 | 909 | 419 / 3 | FLBS | - |
| `everyday/AutoMovieMotionHumanRitual` | 2 | 0 | 2091 | 1797 | 1 | 1117 | - | FLRBS | L39/1117 |
| `internal/door-traversal/humanTravelLeafOpenDoor` | 4 | 0 | 2077 | 2219 | 0 | 950 | 346 / 2 | LPA | - |
| `everyday/AutoMovieMotionHumanTextile` | 8 | 0 | 2061 | 2000 | 0 | 563 | 517 / 4 | FLPRBS | - |
| `internal/floor-support/crawl/prepareBaseCrawlDescent` | 4 | 0 | 2001 | 1637 | 1 | 1277 | 340 / 2 | FLBS | L31/1277 |
| `internal/face-gestures/prepareRubEyes` | 1 | 0 | 1983 | 2138 | 1 | 1982 | - | FLRAS | L31/1982 |
| `internal/floor-navigation/readHumanWalkPath` | 5 | 0 | 1939 | 2378 | 1 | 1350 | 190 / 3 | FLPA | L68/1350 |
| `exercise/AutoMovieMotionHumanConditioning` | 1 | 0 | 1931 | 1691 | 1 | 1930 | - | FLBS | L27/1930 |
| `internal/standing-transitions/standingTransitionsStepOver` | 1 | 1 | 1884 | 2562 | 1 | 1878 | - | LB | L86/1878 |
| `carrying/AutoMovieMotionHumanCarrying` | 3 | 0 | 1883 | 2269 | 0 | 726 | - | FLBS | - |
| `internal/carrying/carry` | 2 | 0 | 1784 | 1887 | 1 | 1619 | 165 / 1 | FLS | L12/1619 |
| `internal/meeting-contacts/prepareHumanMeetingShare` | 8 | 0 | 1742 | 1875 | 0 | 572 | 1170 / 7 | FLS | - |
| `perform/AutoMovieMotionHumanObject` | 9 | 0 | 1741 | 1831 | 1 | 1015 | 726 / 8 | FLPRA | L1213/1015 |
| `internal/seeded-variation/drawHumanVariationBetween` | 3 | 0 | 1714 | 1440 | 1 | 1396 | 318 / 2 | FL | L33/1396 |
| `striking/AutoMovieMotionHumanMelee` | 1 | 2 | 1646 | 1567 | 1 | 1274 | - | FL | L100/1274 |
| `audit/terrainContactVerdicts` | 1 | 0 | 1625 | 1925 | 1 | 1624 | - | FLPRB | L10/1624 |
| `carrier/AutoMovieMotionHumanCarrier` | 2 | 0 | 1588 | 1481 | 0 | 985 | - | FLABS | - |
| `internal/frame-composition/prepareProjectedHumanFrame` | 5 | 0 | 1579 | 1782 | 0 | 504 | 644 / 3 | FLPRS | - |
| `internal/gaze/prepareHumanGazeRequest` | 3 | 0 | 1578 | 1642 | 0 | 691 | - | F | - |
| `authoring/AutoMovieMotionHumanPose` | 7 | 0 | 1570 | 1863 | 0 | 615 | 955 / 6 | FLPRABS | - |
| `internal/expressive/expressiveCoinVanishReveal` | 4 | 0 | 1568 | 1093 | 0 | 687 | 445 / 2 | FLRS | - |
| `internal/bend-search/bendSolve` | 5 | 0 | 1501 | 1025 | 0 | 492 | 697 / 3 | FLRAS | - |
| `internal/prepared-tracks/prepareHumanLimbTrackResult` | 8 | 0 | 1499 | 1497 | 0 | n/a | 1499 / 8 | LRBS | - |
| `internal/everyday/everydayKneel` | 1 | 0 | 1460 | 1484 | 1 | 1459 | - | FLRS | L19/1459 |
| `authoring/AutoMovieMotionHumanClearance` | 3 | 0 | 1434 | 1605 | 0 | 825 | 201 / 1 | FLRABS | - |
| `internal/ball-play/human-ball-play/read` | 5 | 0 | 1434 | 1544 | 0 | 499 | 633 / 3 | S | - |
| `authoring/AutoMovieMotionHumanWeapon` | 4 | 0 | 1414 | 1954 | 0 | 698 | 226 / 2 | FLAS | - |
| `handling/AutoMovieMotionHumanExchangeShake` | 1 | 0 | 1372 | 1280 | 1 | 1371 | - | FLPRA | L41/1371 |
| `internal/walk-tempo/walkClockSteps` | 1 | 0 | 1323 | 1197 | 1 | 1322 | - | LBS | L18/1322 |
| `internal/percussion-strokes/prepareHumanStickStroke` | 4 | 0 | 1308 | 1547 | 0 | 422 | 173 / 1 | FLS | - |
| `internal/object-articulation/prepareHumanObjectSettlement` | 3 | 0 | 1307 | 1513 | 0 | 618 | - | - | - |
| `internal/footwear/wardrobeFootMaterial` | 2 | 0 | 1294 | 1362 | 0 | 756 | - | S | - |
| `authoring/AutoMovieMotionHumanRepeat` | 4 | 0 | 1290 | 1494 | 0 | 826 | 464 / 3 | FLRABS | - |
| `authoring/AutoMovieMotionHumanPhases` | 7 | 0 | 1253 | 1551 | 0 | n/a | 1253 / 7 | FLR | - |
| `internal/human-expression/planHumanSelfAction` | 6 | 0 | 1250 | 1371 | 0 | 397 | 853 / 5 | FS | - |
| `internal/repeat-placement/humanStrokeArm` | 3 | 0 | 1239 | 1408 | 0 | 908 | 331 / 2 | FS | - |
| `internal/meeting-timing/readHumanMeetingWaitSecond` | 7 | 0 | 1238 | 1266 | 0 | n/a | 1238 / 7 | FL | - |
| `internal/grasp/prepareHumanGripCandidatesOf` | 6 | 0 | 1236 | 919 | 0 | n/a | 1236 / 6 | FLS | - |
| `internal/bearing/bearingBear` | 7 | 0 | 1233 | 1068 | 0 | n/a | 1233 / 7 | FLS | - |
| `internal/expressive/expressiveFingerspell` | 3 | 0 | 1219 | 1023 | 0 | 463 | - | FLRBS | - |
| `internal/bend-search/prepareSearchHumanBendSearch` | 1 | 0 | 1191 | 951 | 1 | 1190 | - | LA | L51/1190 |
| `sport/AutoMovieMotionHumanSportFosbury` | 1 | 0 | 1184 | 1338 | 1 | 1183 | - | FS | L30/1183 |
| `internal/face-gestures/checkWatch` | 1 | 1 | 1175 | 1478 | 0 | 159 | - | FLRAS | - |
| `internal/support-contacts/prepareSupportKeySolved` | 2 | 0 | 1153 | 1075 | 0 | 773 | - | S | - |
| `exercise/AutoMovieMotionHumanDrill` | 5 | 0 | 1134 | 1163 | 0 | 338 | 796 / 4 | FLRS | - |
| `internal/locomotion/humanGaitMarch` | 3 | 0 | 1121 | 1244 | 0 | 567 | 145 / 1 | L | - |
| `internal/bearing/bearingLoad` | 4 | 0 | 1115 | 1070 | 0 | 395 | 720 / 3 | FLS | - |
| `internal/human-reaction/reactionTemplates-motion/knockdown` | 2 | 0 | 1099 | 1268 | 0 | 958 | 141 / 1 | FS | - |
| `internal/action-placement/preparePaceHumanMotion` | 7 | 0 | 1097 | 1066 | 0 | n/a | 1097 / 7 | F | - |
| `tasks/AutoMovieMotionHumanTasks` | 12 | 0 | 1081 | 1343 | 0 | 865 | 216 / 11 | FLABS | - |
| `internal/reference-frames/prepareHumanReferenceLevel` | 2 | 0 | 1064 | 800 | 0 | 538 | - | FS | - |
| `locomotion/AutoMovieMotionHumanJumping` | 3 | 0 | 1059 | 905 | 0 | 806 | 253 / 2 | FPS | - |
| `airborne/AutoMovieMotionHumanAerialJump` | 1 | 1 | 1056 | 984 | 0 | 197 | - | FLPS | - |
| `internal/limb-swivel/settleHumanSegments` | 4 | 0 | 1049 | 1402 | 0 | 454 | 595 / 3 | LRS | - |
| `exercise/AutoMovieMotionHumanBalanceWalk` | 1 | 0 | 1008 | 1104 | 1 | 1007 | - | FLPRABS | L326/1007 |
