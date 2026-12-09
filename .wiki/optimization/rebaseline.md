# Post-#5004 motion re-baseline and open research threads

Measured on `campaign/performance` head `f461907fdd` (post-#5004 `8e799e6ca2`) on 2026-12-10 01:54 to 01:58 +09:00 (`machine-lock.md` slot closed at 01:58). Environment: Windows desktop, Node `v22.21.0`, Vitest `5.1.2`, 17.94 GB free RAM of 31.2 GB, no active `ttsc` watch or concurrent heavy processes.

## Command

Run from `packages/motions` in one single-worker sequential pass to amortize Vite transform/import and avoid cross-file contention:

```powershell
pnpm exec vitest run --reporter=verbose --maxWorkers=1 --no-file-parallelism --testTimeout=60000 --hookTimeout=60000 src/internal/sprint-start/prepareSprintStart.test.ts src/internal/body-fit/prepareHumanBodyFitFit.test.ts src/internal/body-fit/fitAuthoredHumanPose.test.ts src/internal/everyday/everydayBrace.test.ts src/internal/arm-trajectory/solver/prepareHumanArmTrajectoryQuadratic.test.ts src/internal/everyday/everydayGesture.test.ts
```

Summary: 6 test files passed, 28 tests passed, total duration 222.63 s (tests 64 %, 141.73 s sum; transform 27 %; import 10 %).

## Measured results vs pre-#5004 CI baseline

CI numbers come from [motion-baseline.md](/D:/github/samchon/automovie@performance/.wiki/performance/motion-baseline.md) (run 48296022789, master `fea66c7d4a`, Ubuntu runner, includes file-level overhead). Local numbers are pure per-test worker execution times from Vitest verbose output; hardware differs, so treat cross-environment ratios as directional rather than controlled deltas.

| File / case | Pre-#5004 CI | Post-#5004 local | Call structure and per-call cost |
| --- | ---: | ---: | --- |
| `prepareSprintStart.test.ts` (3 tests) | 100.0 s | 70.29 s | Sum of 3 tests below |
| `prepareSprintStart` > `prepares the sprint set...` | n/a | 12,481 ms | 1 cold `humanFixtureBody` + 1 `prepareSprintStart` (includes cold rig/JIT warm-up) |
| `prepareSprintStart` > `refuses invalid set...` | n/a | 315 ms | 1 warm `humanFixtureBody` + 2 immediate parameter refusals |
| `prepareSprintStart` > `crouches in the runner's own seconds...` | 94.2 s | 57,492 ms | 1 body + 16 `prepareSprintStart` calls: 3,593 ms raw (3,574 ms net of 315 ms body) |
| `everydayBrace.test.ts` (6 tests) | 70.2 s | 37.25 s | `holds` 4,629 ms (1b+2), `set` 1,770 ms (1b+1), `replay` 3,548 ms (2b+2), `seed` 3,346 ms (2b+2), `char` 3,059 ms (1b+2), `scatter` 20,899 ms (12b+12, 1,742 ms/call incl. body) |
| `everydayGesture.test.ts` (4 tests) | 61.5 s | 31.51 s | `nod` 214 ms (1b+1 head-only), `replay` 3,726 ms (2b+2 `palmsUp`), `seed` 3,394 ms (2b+2), `scatter` 24,172 ms (12b+12, 2,014 ms/call incl. body) |
| `fitAuthoredHumanPose.test.ts` (4 tests) | n/a | 2.45 s | `soles/knee` 2 ms (fit ran in `describe` setup), `centre` 83 ms (1 feasible fit), `scatter/replay` 459 ms (7 feasible fits, ~66 ms/fit), `refuses` 1,908 ms (4 infeasible fits, ~477 ms/fit) |
| `prepareHumanBodyFitFit.test.ts` (9 tests) | n/a | 224 ms | No-target 3 ms, reachable 4-DOF 13 ms, infeasible 2 m 55 ms (4.2x), balance forms 124 ms (2 fits), 5 exterior/contact cases 5 to 8 ms |
| `prepareHumanArmTrajectoryQuadratic.test.ts` (2 tests) | n/a | 4 ms | Synthetic `n = 1` QP unit tests: 3 ms and 1 ms |

## Key findings and corrections to prior analysis

- Call-count correction: [prepareSprintStart.test.ts:77-81](/D:/github/samchon/automovie@performance/packages/motions/src/internal/sprint-start/prepareSprintStart.test.ts) invokes `prepareSprintStart` 16 times (2 in `assert.equal`, 2 in `assert.notEqual`, 6 novice, 6 elite), not 14 as recorded in [motion-baseline.md](/D:/github/samchon/automovie@performance/.wiki/performance/motion-baseline.md) and [solve-structure.md](/D:/github/samchon/automovie@performance/.wiki/optimization/solve-structure.md). Pre-#5004 CI mean was 5.89 s/prep (not 6.73 s/prep); post-#5004 local mean is 3.57 s/prep net of body build.
- Scope correction to [solve-structure.md](/D:/github/samchon/automovie@performance/.wiki/optimization/solve-structure.md): `prepareSprintStart` does not run only one whole-body fit plus closed-form work. [planSprintStart.ts:322-343](/D:/github/samchon/automovie@performance/packages/motions/src/internal/sprint-start/planSprintStart.ts) also pushes both arms through `humanPlacedArm` with `humanArmPlannedTogether`, which `planHumanAction` routes through the two-arm trajectory solver (`planHumanArmTrajectory`), followed by `prepareHumanPlan` track baking.
- Arm-trajectory solver weight: standalone feasible body-fits measured tens of milliseconds (`prepareHumanBodyFitFit` 13 ms at 4 DOF; `fitAuthoredHumanPose` 66 to 83 ms whole-body), whereas two-arm planned actions without body-fit measured seconds per preparation (`everydayGesture` `palmsUp` roughly 1.7 to 1.8 s/prep net of `humanFixtureBody`, against 214 ms for head-only `nod` including body; `everydayBrace`, which plans both arms via `prepareBraceArms` in [prepareBrace.ts:69-72](/D:/github/samchon/automovie@performance/packages/motions/src/internal/floor-support/bracing/prepareBrace.ts), roughly 1.4 to 1.5 s/prep net of body). This suggests a substantial share of `prepareSprintStart`'s remaining 3.57 s may sit in two-arm trajectory planning or action baking rather than `sprintStartSetFit`, though that split is inferred and not yet measured in-process.
- Infeasible-solve burn confirmed post-#5004: `fitAuthoredHumanPose` infeasible fits averaged 477 ms vs 66 to 83 ms feasible (5.7x to 7.3x), and `prepareHumanBodyFitFit` infeasible 4-DOF fit took 55 ms vs 13 ms feasible (4.2x). This directly supports Item 1 (fail-fast stagnation detection).
- Uncached fixture noise: [humanFixtureBody.ts:18-23](/D:/github/samchon/automovie@performance/packages/motions/src/internal/test/motions/humanFixtureBody.ts) rebuilds the body and solves quiet stance on every call (roughly 214 to 315 ms warm). `everydayBrace` and `everydayGesture` variation tests call `humanFixtureBody` inside every loop iteration, adding roughly 2.6 to 3.8 s of fixture overhead to their 12-call scatter tests.

## Measurement caveats and what still needs in-process instrumentation

- Hardware mismatch: local Windows desktop vs CI Ubuntu runner prevents isolating the exact #5004 percentage delta without a post-#5004 CI `test-run.yml` comparison.
- No stage or iteration counts yet: running unmodified tracked files gives only test-level wall times. An opt-in in-process profiler (Item 0) is still required to split `prepareSprintStart` across `sprintStartSetFit`, `planHumanArmTrajectory` and `prepareHumanPlan`, and per solver to record convexifications, trust-box solves per convexification, IP iterations per solve, exact evaluations, violation escalation sequences (to calibrate Item 1's 1-round vs 2-round stagnation gate and 0.98 ratio), and arm-solver sparsity pattern coincidence rate across convexifications (needed for Item 3's second half).
- Three pre-#5004 slowest failed CI cases (172.9 s, 136.2 s, 113.9 s in `motion-baseline.md`) were not run in this compact pass and still need post-#5004 measurement before claiming Item 1's wall-time impact.

## Remaining open optimization research threads (handover audit)

Compiled from [render-gpu-inventory.md](/D:/github/samchon/automovie@performance/.wiki/performance/render-gpu-inventory.md), [render-findings.md](/D:/github/samchon/automovie@performance/.wiki/performance/render-findings.md), [scaffold-cli-startup.md](/D:/github/samchon/automovie@performance/.wiki/performance/scaffold-cli-startup.md), [motion-core.md](/D:/github/samchon/automovie@performance/.wiki/architecture/motion-core.md), [motion-everyday-round1.md](/D:/github/samchon/automovie@performance/.wiki/performance/motion-everyday-round1.md), and `.wiki/oss/*.md`:

- Arm solver pattern coincidence rate (Item 3, `plan.md`): frequency at which consecutive convexifications keep identical active-side sparsity in `prepareHumanArmTrajectoryQuadratic` is unmeasured; determines whether cross-convexification symbolic reuse pays off beyond q-only penalty updates.
- Body-fit trust box vs `NEAR` contact window ([motion-core.md:23](/D:/github/samchon/automovie@performance/.wiki/architecture/motion-core.md)): scaling the box to radians-in-degrees (5.7) let a step jump past the 4 cm `NEAR` band (`HumanMountOnPlan` stirrup 6.6 mm inside arch); open question is per-variable box sizing from `NEAR` and lever arm, or widening `NEAR` with the box, alongside Item 7's 0.01 vs 0.1 box measurement.
- Lazy kernel preparation (`??=`) payoff ([motion-core.md:29-31](/D:/github/samchon/automovie@performance/.wiki/architecture/motion-core.md), [precompute-sampling.md](/D:/github/samchon/automovie@performance/.wiki/oss/precompute-sampling.md)): 40 remaining `motion-core` sites plus archetype producers violate prepare-then-sample, with no in-process microbenchmark yet isolating hoisted vs lazy cost.
- Finite-difference caller hotness (Item 4, `plan.md`): `prepareHumanArmReachAttitude` (`n = 2`) and `prepareReadHumanCarriedCouplingFit` (`n = 6`, hand-rolled central differences) have unmeasured share of real production prep time.
- Stance planner per-stance cost ([motion-everyday-round1.md:25-27](/D:/github/samchon/automovie@performance/.wiki/performance/motion-everyday-round1.md)): `Mat.pushUp` (3.4 s/set) and `Mat.sidePlank` (8 s/side) are dominated by `Terrain.support` fitting `2N + 4` to `2N + 6` stances per set; per-stance fit cost has not been profiled in isolation.
- Render collision `sync` 14 us/proxy cause ([render-findings.md](/D:/github/samchon/automovie@performance/.wiki/performance/render-findings.md) F2): `syncPersistentCollisionWorld` cost `13.81 ms/f` over roughly 892 dirty proxies in #4981 with no verified cause; requires a CPU profile on `bench-basketball` in CI before altering proxy contracts or lazy materialization.
- Render F1 clone-exclusion delta and F5 exact-contact contract ([render-findings.md](/D:/github/samchon/automovie@performance/.wiki/performance/render-findings.md)): F1's reduction of `motion=82.71 ms/f` on reflected clones is unmeasured on `bench-basketball`; F5 (`mountInspectorScene.test.ts` skip) awaits an `engine` decision on whether exact contact (gap 0) is a finding.
- GPU offload open items ([render-gpu-inventory.md](/D:/github/samchon/automovie@performance/.wiki/performance/render-gpu-inventory.md) rows 3 and 12): cross-frame PBO readback/upload pipelining requires a `scaffold-cli` draw-host protocol change to issue frame N+1 before collecting N; contact-sheet assembly and label stamping (`raster-processing/createRasterSheet`, `addRasterSheetFrame`, `stampRasterLabel`) remain unmeasured on CPU and can only blit on GPU where the browser page assembles the sheet.
- CLI and packaging deltas pending green CI ([scaffold-cli-startup.md](/D:/github/samchon/automovie@performance/.wiki/performance/scaffold-cli-startup.md)): lazy command imports and compile cache (`71b264b2fd`), Vite dev-server draw page (`bf0af0b92f`, #5039), ES-build dedup (`74670dcd0a`, `53be09d1be`, `c39a0df988`, #5026/#5040) all await a green `campaign-cli-startup` CI run (plus fixing the base-side `ERR_UNSUPPORTED_DIR_IMPORT` harness error); `interface`'s `default` flip and CommonJS-only SDK ES builds remain open under #5026.
