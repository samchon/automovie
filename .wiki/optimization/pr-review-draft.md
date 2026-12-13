# PR #5016 review comment draft (working record)

This working draft collects verified material for the next `COMMENT` review on [PR #5016](https://github.com/samchon/automovie/pull/5016). Do not publish until the second-pass batch, matched local comparisons, CI checks and issue reconciliation are complete. Keep single-action timings separate from full takes, and historical checkpoints separate from current head measurements.

## Revision scope

- Product baseline: `6e5eef9ea8` (CI profile `49115520550`, merge `2c6d358386`).
- First-pass published head: `22f5fc378e` (CI profile `49131861870`, merge `2d2b4bc94be4`; `build` `49131861746`, `test-build` `49131861797`, `e2e` `49131861731` passed; `test-run` `49131861766` completed with `failure`; `website` `49131861773` pending completion).
- Local handover base: `a8773cb19c`.
- Second-pass commits landed locally (unpushed pending final verification):
  - `877257fbb7` (`docs(skills): apply user-approved film-scale motion and tooling rules`) and `15dd423397` (`docs(skills): allow re-entrancy-guarded overwritten scratch workspaces while banning result caches`).
  - `caf07bbd03` (`fix(engine): restore stride foothold failure wording and pose admission coercion`) — fixes both `packages/engine` failures from `49131861766`.
  - `7428b470db` (`perf(engine): accelerate Cholesky digit descent, selective FK, hull extraction, and clip sampling`) — 30 targeted engine Vitest files (151/151) and shared `ttsc` watch (0 errors) passed; matched speedup measurements pending post-2nd-pass run.
  - Remaining owner commits (`brace`, `limbs`, `timing`, `entities`, `website`): pending.

## First-pass CI rebaseline (`22f5fc378e` vs `6e5eef9ea8`)

| Metric | `6e5eef9ea8` (49115520550) | `22f5fc378e` (49131861870) | Delta |
| --- | ---: | ---: | --- |
| Total rows | 1,038 | 1,030 | -8 (action consolidation) |
| Measured (within budget) | 439 | 571 | +132 |
| Slow | 32 | 23 | -9 |
| Refused | 385 | 394 | +9 (includes 2 former errors) |
| Timeout | 26 | 25 | -1 |
| Error | 2 | 0 | -2 (`victory-lap:1/3` now typed reach refusals) |
| Missing | 154 | 17 | -137 (entity and activity fixtures added) |
| Matched same-frame timed rows (n = 432) prep | 1,420.75 s | 1,053.39 s | 1.35× (255 faster, 177 slower; digests changed) |
| Matched same-frame timed rows (n = 432) sample | 64.03 s | 63.86 s | 1.00× |

Notable whole-take preparation reductions in CI: `mat-work:2` 45.60 → 8.99 s (5.07×; all four `mat-work` takes moved from slow to measured), `trial:inchworm` 29.65 → 3.16 s (9.37×), `trial:pushUp` 21.44 → 2.51 s (8.55×), `trial:plank` 16.30 → 1.94 s (8.41×), `trial:sidePlank` 23.48 → 3.00 s (7.83×). `fixture:climbLadderAccess` (`7f1c4e48b6`) passed both type checking and playback (2,281.49 ms prep, 369.09 ms sample, 481 frames, 20 s).

## User authority updates (2026-12-14 01:39, 01:41, 01:47 and 01:53 KST)

At 01:39 KST the user explicitly authorized adjusting tolerances as needed ("no sacred cows"), keeping universal best-practice principles from the skills while judging outside them by universal engineering and open-source best practices, and proposing changes frankly for any obstructing rules in `AGENTS.md` or `.agents/skills/**`. At 01:41 KST the user further mandated trusting proven open-source implementations over the existing custom implementation, with no sacred cows across core, engine or primitives as long as repository conventions are met. At 01:47 KST the user approved five of the six initial skill proposals (warm starts, preparation-time value deduplication, film-scale solver tolerances, film-scale OSS adaptation and ephemeral in-memory diagnostics) and explicitly rejected relaxing the one-declaration-per-file rule (`convention.md:19`), which remains strictly enforced. At 01:53 KST the user approved proposal 7, permitting re-entrancy-guarded overwritten scratch workspaces (`Float64Array` / pose-frame buffers, full overwrite before read, zero escaping aliases) while keeping hidden result caches strictly forbidden.

Every tolerance adjustment (such as aligning sub-millimetre robotics solver tolerances to `AutoMovieEngineFilmTolerance`) and every direct open-source core/engine/primitive replacement is documented in its commit body and in [audit-and-algorithms.md](../oss/audit-and-algorithms.md); the six approved skill edits are committed on this branch and tracked alongside the rejected one-declaration-per-file proposal in [skill-proposals.md](skill-proposals.md).

## Second-pass root-cause changes and OSS rationale

Full source citations, applicability conditions and limits live in [audit-and-algorithms.md](../oss/audit-and-algorithms.md). Summary of dispatched root-cause tracks (update with exact commit SHAs as each owner lands):

- Direct floor stance construction and bilateral symmetry (`brace`): rigid pitch/roll support-plane alignment plus two-bone closed-form limb closure (`ozz-animation` `744eb9d99f` `IKTwoBoneJob`, Elias and Wen 2023) before LM/SQP; extend `preparePairedFloorSupport` to symmetric floor stances; pass analytic `stepRows` to recovery in `prepareHumanBodyFitFit.ts:422`. Commit: pending.
- LM stopping, Cholesky normal equations, fast FK/clip readers and CCD cleanup (`engine`): landed locally in `caf07bbd03` and `7428b470db` (30 targeted engine Vitest files, 151/151 tests passed, 0 type errors): `prepareDenseCholesky.ts` (`ceres-solver` `70d6efc7c7` `DenseNormalCholeskySolver`, `LL^T` for SPD `G + mu * I`), `maxIterations` + `functionTolerance` + `admitted` early exit before final Jacobian in `prepareDescendDigitTasks` / `prepareFitDigitDescent`, stack-only single-bone FK + Proposal 7 re-entrancy-guarded scratch workspaces (`workFrames`, `articScratch`) in `prepareReadPoseChannels`, O(1) uniform clip indexing in `prepareReadMotion`, flat-scalar two-bone/swivel IK, flat `Float64Array`/`Uint8Array` `preparePoseInterval.ts`, copy-on-write `prepareContactImpactScan`, constant airborne factor, vertex-indexed convex hull (`preparePhysicalHullLoop.ts` / `physicalHullTriangles.ts`), fixed-chain entity root composition, and fixes for both `49131861766` engine test failures (`findStrideFoothold.ts`, `prepareSkeletonPoseResolution.ts`). Matched timings: pending post-2nd-pass rebaseline.
- Grasp ordering, swivel-escape transport, crouch pruning and SE(3) root-local knot reuse (`limbs`): facing-azimuth sorting and O(1) reach-annulus pre-filter in `prepareHumanGraspSearch` (`wine-toast:2`); duplicate-clamped swivel skipping and single-waypoint normal-offset geometric escape replacing the extra `repairHumanArmTransport` SQP pre-pass (`a-bicycle-ride:2`, `wardrobe-change:0/1`, `chokehold:0`, `talking-hands:0/1`, `charades:0/1`); closed-form 2D shoulder filter in `prepareFixedHumanReachLower`; allocation-free root-local SE(3)-invariant posture comparison in `sameHumanArmFitInput` so moving rides and carries collapse redundant arm knots. Commit: pending.
- Settlement dirty-flag skip, moving speed bounds and gait/settlement fixes (`timing`): exact DAG dirty-flag skip for redundant `prepareAgain` calls in `settleHumanSegments` (`planSupport`, `rideSeated`, `bikeTransfer`, `getIn`), safe posture-grid sharing in `fitHumanSegment` for deterministic prop/drive rides, certified moving-body speed bounds in `arrest-human-strikes/prepareMeasured.ts` to enable FCL conservative advancement (`fcl` `ae86ecde78`), sparse carry anchoring, and walking thigh overlap fix on `a.walk#1` without weakening the 10 mm threshold. Commit: pending.
- Quadruped stride-phase preparation and rest-geometry hoisting (`entities`): hoist `??=` rest solids and affordance lookups in `archetypes`, reuse Z-invariant `bodyFloor` across shift trials, and prepare periodic stride keys once (`Cheetah-Software` `c71c5a138d`, `ozz-animation` `744eb9d99f`). Commit: pending.
- Fixture repair (`website`): restore reachable strike targets for `fixture:palmHeel`, `fixture:leadKnee` and `fixture:rearKnee` in `website/build/profileFixtures.ts` while preserving the 10 fixed strike fixtures from `241225b2a8`. Commit: pending.

## Matched before/after local measurements

Part 1 uncontended quiet-CPU first-pass rebaseline (`6e5eef9ea8` vs `22f5fc378e`, 16:40Z–16:56Z, 0 concurrent Node/Vitest/esbuild processes, matched in-memory bundles, alternating order; full tables and 12-category V8 breakdown in [rebaseline.md](rebaseline.md)):

- Body setup (`m-average`): 427.0 → 432.0 ms (0.99×).
- Single actions (`6e5eef9ea8` → `22f5fc378e` medians): `sidePlank` left 2 s 17,217.6 → 3,365.9 ms (5.12×), `sidePlank` right 1 s 17,334.4 → 3,458.8 ms (5.01×), `pushUp` wide 2 9,776.6 → 3,180.6 ms (3.07×), `pushUp` wide 1 9,948.9 → 3,065.5 ms (3.25×), `walk_2m` 70.0 → 73.6 ms (0.95×), `gesture_palms` 1,160.1 → 1,178.6 ms (0.98×), `gesture_stopPalm` 659.4 → 631.5 ms (1.04×), `gesture_clap` 11,525.3 → 11,445.8 ms (1.01×), `kick_front` 57.2 → 57.5 ms (0.99×), `crawlDown` 482.3 → 480.2 ms (1.00×).
- SDK full performances (`6e5eef9ea8` → `22f5fc378e` medians, 0 errors, `orderDiff = 0.0e+0` across 300 fwd/rev/shuf reads): `sdk_sidePlank_R1` 35,244.4 → 3,874.6 ms (9.10×; 300 shuf 297.2 → 233.7 ms), `sdk_pushUp_W1` 19,217.6 → 3,457.7 ms (5.56×; 300 shuf 269.6 → 237.8 ms), `sdk_walk_2m` 137.4 → 79.8 ms (1.72×; 300 shuf 31.5 → 22.5 ms), `sdk_reach_pickUp` 2,103.7 → 1,942.7 ms (1.08×; 44% still in settlement), `sdk_handshake_pair` 461.3 → 432.2 ms (1.07×), `sdk_carry_walk` 2,374.5 → 2,253.8 ms (1.05×; 46% still in settlement), `sdk_run` 239.3 → 183.4 ms (1.31×), `sdk_compose` 2,726.4 → 2,713.7 ms (1.00×; 43% in settlement).
- Key V8 bottleneck attribution on `22f5fc378e`: `sidePlank`/`pushUp` prep is 52–59% `3_wholeBodyFit` + 21–26% `preparePhysicalShapeBoundsFromFrame:half5`; `gesture_clap` (13.27 s) is 56.4% `prepareSolveHullSegment`/`prepareReadPhysicalHullFacesPoint` + 38.2% allocation/GC; `sdk:reach_pickUp`/`carry_walk` are 48–54% joint-projection/bilinear-box/arm-overshoot + 41–46% allocation/GC; `sidePlank`/`pushUp` 300 `time(t)` reads are 62–72% `prepareLowestFromShapeFrame.ts`.

Part 2 composite takes (`22f5fc378e` vs `6e5eef9ea8`) and post-2nd-pass matched comparisons are pending from `verification`.

## Accuracy, regression checks and unresolved defects

- Confirmed first-pass regressions to track to resolution:
  - Six `measured → slow`: `talking-hands:0/1`, `charades:0/1`, `picnic:0`, `saloon-gunfight:0`.
  - Three `refused → timeout`: `wardrobe-change:0/1`, `chokehold:0`.
  - One `slow → refused`: `car-trip:2`.
  - Three `measured → refused`: `fixture:palmHeel`, `fixture:leadKnee`, `fixture:rearKnee` (confirmed fixture-target change in `241225b2a8`).
- Still-slow takes requiring second-pass verification: `wine-toast:2` (15.48 s), `a-bicycle-ride:2` (28.10 s), `cardio-corner:0..3` (19.1–32.9 s), `trial:sidePlank` (3.00 s), `trial:pushUp` (2.51 s), `trial:plank` (1.94 s), `trial:inchworm` (3.16 s).
- Completed `test-run` `49131861766` (`22f5fc378e`, job `151136675281`, artifact `16685109177`): 9 packages plus integration passed 100% (`config` 2/2, `evidence` 49/49, `template` 23/23, `recovery` 636/636, `render` 1,741/1,741, `ingest` 218/218, `human` 479/479, `cli` 415/415, `archetypes` 3,560/3,560); 65 failed tests across 34 files remain to fix in the second pass: `packages/engine` 2/10,482 (fixed in `caf07bbd03`), `packages/viewer` 1/160 (`mountInspectorScene.test.ts:794`), `gallery` 4/90 (`SCENES_EVERYDAY.test.ts:40` `meeting` gesture overlap, routed to `limbs`), and `packages/motions` 58/7,371 across 30 files taking 2,098.5 s (`brace` 13 files / 15 fails; `limbs` 10 files / 27 fails including `WeaponStageBlade.test.ts` 9 fails taking 1,451 s; `timing` 7 files / 15 fails). `website` `49131861773` passed Steps 7–8, failed Step 11 (`Bake gallery`, 30m 21s) and remained running Step 17 (`Scene checks`).
- Issue backlog reconciliation against [dossier.md](../issues/dossier.md): 183 open GitHub issues audited against `origin/master..HEAD` and `test-run` `49131861766` (177 in dossier, 6 filed later including `#5117` and excluded `#5118–#5122`; 27 excluded realistic-human issues untouched). Zero open issues are already resolved on `origin/master`, so zero issues are closed before PR #5016 merges on a green head. Among the 25 open issues awaiting merge on `campaign/performance`, five remain red in `49131861766`/`49131861773` (`#4927`, `#4937`, `#4939`, `#4947`, `#5008`) and will be re-verified after second-pass fixes; the remaining awaiting-merge package suites (`#3534`, `#4369`, `#4981`, `#5029`, `#5030`, `#5037`, `#5039`, `#5040`, `#5053`, `#5058`, `#5067`, `#5079`, `#5083`) passed on `49131861766` and await PR #5016 merge. Stale already-closed December 10 rows (52 in `Accepted`, 31 in `Resolved, awaiting merge`) are flagged at the top of [dossier.md](../issues/dossier.md).
