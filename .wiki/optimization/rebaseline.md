# Motion measurements and comparison limits

## PR #5016 checkpoint

[6e5eef9ea8](https://github.com/samchon/automovie/commit/6e5eef9ea8) is the source checkpoint for the [new plan](plan.md). No matched before-and-after CI run for that checkpoint is established here. Keep three kinds of evidence separate.

| Scope | Preparation | Sampling | What the comparison supports |
| --- | ---: | ---: | --- |
| [CI 49112399601](https://github.com/samchon/automovie/actions/runs/49112399601), merge `de441078d0`, 396 completed takes | 1,664.16 s | 73.26 s | Preparation took longer in 387 takes. The sampling column includes some reader setup. |
| Same CI, four mat-work takes | 187.78 s | See [timed rows](../performance/motion-cost-plan.md) | The whole scene includes several actions. Attribute time once per take. |
| [Local profile](../performance/motion-cost-candidates.md), `151f8acecb` with concurrent edits, left side plank and wide push-ups | 20.83 s and 10.16 s | 112.06 ms and 84.89 ms for the first 121 reads | Preparation invoked 29 and 23 whole-body minimizations. Another probe recorded none during 242 playback reads per action. |

The [combined artifact](https://github.com/samchon/automovie/actions/runs/49112399601/artifacts/16676281200) contains 357 measured, 39 slow, 396 refused, 21 timed out and 224 missing rows. Stage timings cover only the first two groups. The report failed. Keep elapsed time to failure separate from solver time. Missing rows have no measured duration.

## Support experiments on December 13

On a shared Windows host with Node 24.18.0, bundle the motion sources in memory with esbuild, construct one `m-average` fixture and use a fresh action context per action. Pass a context with `{side: "left", hold: 2}` to `AutoMovieMotionHumanMat.sidePlank`, then a context with `{variant: "wide", count: 2}` to `AutoMovieMotionHumanMat.pushUp`. Exclude fixture creation and evaluator binding. Read the plan at seconds `i / 12` for i from 0 through 120 and sum root heights. The following single observations used changing working trees. Times are milliseconds.

| Local observation, KST | Plank preparation | Plank reads | Push-up preparation | Push-up reads |
| --- | ---: | ---: | ---: | ---: |
| 22:07–22:08 before the support residual change, base `c3a8531bf5` | 20,726 | 101 | 10,256 | 71 |
| 22:12–22:13 with changes committed as `5f2b0e5989` | 17,615 | 99 | 8,538 | 67 |
| 22:23 in-memory toe pad experiment, including trace output | 12,435 | 88 | 5,830 | 37 |
| 22:26–22:27 working tree before `6e5eef9ea8`, including heel path changes | 17,882 | 100 | 10,159 | 62 |

The first two observations had matching root-height sums of 28.43399 and 29.63813. The last two differed from those and each other. A matching sum alone cannot establish equivalent poses. The last run also used a different bundle with test modules. Repeat with a fixed harness, separate the pad and heel changes and compare the original target schedule, pose, floor gap and clearance over the whole action. Do not extrapolate the fastest observation to the checkpoint.

The 22:15 diagnostic trace on `9dc346ed4b` found 8,156 signed residual reads in one failed side plank recovery at `lift3Via2`. A later probe found a toe pad about 1.14 mm below the floor while the lowest rigid toe witness lay about 0.25 mm above it at one push-up key. Check that the goal and the floor reader agree on the material point before spending more iterations. At 22:19 the low-table scramble ended with the left ball at 0.424964 m against a 0.425 m top, yet the next gesture reported 12 mm of forearm overlap. Preserve the downstream check. In the 22:26–22:27 working tree, the standing lean reached the wall fixture but missed the counter by 128.0 mm. The brace-to-sit check recorded the spine overlapping the right forearm by 10.028 mm at 2.975 s at 240 Hz. These remain reproduction cases for the checkpoint.

## Matched local probes after the handoff

The Windows host ran Node 24.18.0. These probes use in-memory esbuild bundles and exclude compilation. They measure individual actions or isolated stages. None establishes a whole-take speedup.

### Support actions

The first support pass compared the sources at `041b1bd5c3` against a working tree based on `374d13ee55` with uncommitted changes. Both used the `m-average` body. The sample time includes copying the result of each read. Times are milliseconds.

| Action | Prepare before | Prepare after | 121 reads before | 121 reads after |
| --- | ---: | ---: | ---: | ---: |
| Side plank, left, hold 2 s | 15,778.47 | 4,825.99 | 109.84 | 98.78 |
| Wide push-up, count 2 | 9,482.66 | 3,456.17 | 53.43 | 72.85 |

For each action, the 121 poses at seconds `i / 12` matched their copies on reverse and shuffled reads, with the shuffle taking indices `(37 * i + 19) % 121`. That checks order independence. The push-up reads took longer. Both preparations remain above 100 ms.

### Rigid slider

At 00:09 KST on December 14 a paired probe used the shared tree at `08a4d99555` and swapped only the operation plan, lean and elbow preparation between `6e5eef9ea8` and `ee40061c64`. It used the rigid [affordance fixture](../../packages/motions/src/affordance/AutoMovieMotionHumanAffordance.test.ts), an `m-average` performer, 8° entry pitch and 0.04 m travel. The median of 19 alternating trials after three warm-ups moved from 121.269 to 121.957 ms for preparation. Shoulder-only pose reads fell from 22 to two, one for the elbow knots and one for the standing reach bounds.

The 121 root and trunk reads at shares `((37 * i + 19) % 121) / 120` took 1.9105 → 1.9169 ms in total, with no shoulder reads on either path. The first pose and summed root heights matched exactly. Fewer shoulder reads did not give a measurable elapsed gain here. The elbow search, full arm plan and live contacts still need separate attribution.

### SDK placement and settlement

At 00:03 KST on December 14 the SDK probe compared `041b1bd5c3` with the working tree based on `e6b794cc72`. Use a trained `m-average` performer and the seed `timing`. Each action made two callbacks. Read the bones at 300 permuted shares `(73 * i % 300) / 299`. The first pose replayed exactly after the reads. The table includes concurrent support changes, so only the settlement column isolates that stage. Times are milliseconds.

| SDK action | Total preparation | Placement | Settlement | 300 reads |
| --- | ---: | ---: | ---: | ---: |
| Side plank, right, hold 1 s | 34,386.40 → 4,937.12 | 17,698.31 → 4,726.58 | 16,508.11 → 0.89 | 207.24 → 225.05 |
| Wide push-up, count 1 | 17,995.47 → 3,380.94 | 8,435.88 → 3,285.86 | 9,491.80 → 0.50 | 131.08 → 189.39 |

The separate two-metre walk took 68.58 → 71.12 ms to place and 54.83 → 0.224 ms to settle. Thigh overlap at one second fell from 10.403 to 8.158 mm and remains a defect. The SDK run and composition modules passed the local probe. Their preparation times increased from 434 to 435 ms and 2,598 to 2,842 ms. Their 88 and 440 reads took 28 → 38 and 61 → 70 ms respectively.

### Relational goals and retargeted pins

The [engine change](https://github.com/samchon/automovie/commit/374d13ee55) passed 14 focused tests on December 13 at 23:35 KST. The comparison used the prior sources at `6e5eef9ea8` and a working tree based on `691393d415` with the engine edits. These are medians in milliseconds from seven alternating runs after two warm-ups on a shared machine.

| Probe | Bind before → after | Work before → after | Repeated work and accuracy |
| --- | ---: | ---: | --- |
| Seven bones, 61 keys at 30 Hz, 122 displaced bilateral pins | 0.091 → 1.187 | 57.456 → 31.629 for key correction | Binding read the rest rig 14 → 116 times. The correction pass made 5,124 → 0 rest reads. Maximum residual stayed at 2.297 × 10⁻¹⁶ m. The pass prepares keys and has no playback reader. |
| Frozen stickman target, 24 shuffled active reads | 0.019 → 0.032 | 30.705 → 23.983 for all reads | Target calls moved from playback to binding, one call in total. All 24 active fits remained. Maximum residual was 2.715 × 10⁻⁵ m. |
| Tracked target, same reads | 0.0069 → 0.0066 | 24.523 → 24.677 for all reads | The target still needed 24 calls. Maximum residual was 8.879 × 10⁻⁵ m. |

## Historical December 10 measurements

The following record predates the checkpoint. Item numbers refer to the [archived solver plan](https://github.com/samchon/automovie/blob/6e5eef9ea8/.wiki/optimization/plan.md). Use [remaining work](remaining.md) for current decisions.

Measured on `campaign/performance` head `f461907fdd` (post-#5004 `8e799e6ca2`) on 2026-12-10 01:54 to 01:58 +09:00 (`machine-lock.md` slot closed at 01:58). Environment: Windows desktop, Node `v22.21.0`, Vitest `5.1.2`, 17.94 GB free RAM of 31.2 GB, no active `ttsc` watch or concurrent heavy processes.

## Command

Run from `packages/motions` in one single-worker sequential pass to amortize Vite transform/import and avoid cross-file contention:

```powershell
pnpm exec vitest run --reporter=verbose --maxWorkers=1 --no-file-parallelism --testTimeout=60000 --hookTimeout=60000 src/internal/sprint-start/prepareSprintStart.test.ts src/internal/body-fit/prepareHumanBodyFitFit.test.ts src/internal/body-fit/fitAuthoredHumanPose.test.ts src/internal/everyday/everydayBrace.test.ts src/internal/arm-trajectory/solver/prepareHumanArmTrajectoryQuadratic.test.ts src/internal/everyday/everydayGesture.test.ts
```

Summary: 6 test files passed, 28 tests passed, total duration 222.63 s (tests 64 %, 141.73 s sum; transform 27 %; import 10 %).

## Measured results vs pre-#5004 CI baseline

CI numbers come from [motion-baseline.md](../performance/motion-baseline.md) (run 48296022789, master `fea66c7d4a`, Ubuntu runner, includes file-level overhead). Local numbers are pure per-test worker execution times from Vitest verbose output; hardware differs, so treat cross-environment ratios as directional rather than controlled deltas.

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

- Call-count correction: [prepareSprintStart.test.ts:77-81](../../packages/motions/src/internal/sprint-start/prepareSprintStart.test.ts) invokes `prepareSprintStart` 16 times (2 in `assert.equal`, 2 in `assert.notEqual`, 6 novice, 6 elite). Pre-#5004 CI mean was 5.89 s/prep; post-#5004 local mean is 3.57 s/prep net of body build.
- At `f461907fdd` `planSprintStart` also pushed both arms through `humanPlacedArm` with `humanArmPlannedTogether`, which `planHumanAction` routes through the two-arm trajectory solver (`planHumanArmTrajectory`). Since 6ee83dbbd5 the sprint start keys its arms with `AutoMovieMotionHumanReach.arm` instead, so the figures above predate that change.
- Arm-trajectory solver weight: standalone feasible body-fits measured tens of milliseconds (`prepareHumanBodyFitFit` 13 ms at 4 DOF; `fitAuthoredHumanPose` 66 to 83 ms whole-body), whereas two-arm planned actions without body-fit measured seconds per preparation (`everydayGesture` `palmsUp` roughly 1.7 to 1.8 s/prep net of `humanFixtureBody`, against 214 ms for head-only `nod` including body; `everydayBrace`, which plans both arms via `prepareBraceArms` in [prepareBrace.ts:69-72](../../packages/motions/src/internal/floor-support/bracing/prepareBrace.ts), roughly 1.4 to 1.5 s/prep net of body). `AutoMovieMotionHumanTouch.touch` took about 20 s per preparation (motion-combat, the grappling rows after 9e9668fa00), and gesture and brace plan both arms.
- Infeasible-solve burn confirmed post-#5004: `fitAuthoredHumanPose` infeasible fits averaged 477 ms vs 66 to 83 ms feasible (5.7x to 7.3x), and `prepareHumanBodyFitFit` infeasible 4-DOF fit took 55 ms vs 13 ms feasible (4.2x). These timings motivate profiling refusals. They cannot validate a stopping rule.
- Uncached fixture noise: [humanFixtureBody.ts:18-23](../../packages/motions/src/internal/test/motions/humanFixtureBody.ts) rebuilds the body and solves quiet stance on every call (roughly 214 to 315 ms warm). `everydayBrace` and `everydayGesture` variation tests call `humanFixtureBody` inside every loop iteration, adding roughly 2.6 to 3.8 s of fixture overhead to their 12-call scatter tests.

## Measurement caveats and what still needs in-process instrumentation

- Hardware mismatch: local Windows desktop vs CI Ubuntu runner prevents isolating the exact #5004 percentage delta without a post-#5004 CI `test-run.yml` comparison.
- No stage or iteration counts in this December 10 run: running unmodified tracked files gives only test-level wall times. An opt-in in-process profiler (Item 0) is still required to split `prepareSprintStart` across `sprintStartSetFit`, `planHumanArmTrajectory` and `prepareHumanPlan`, and per solver to record convexifications, trust-box solves per convexification, IP iterations per solve, exact evaluations, violation escalation sequences (to calibrate Item 1's 1-round vs 2-round stagnation gate and 0.98 ratio), and arm-solver sparsity pattern coincidence rate across convexifications (needed for Item 3's second half).
- Three pre-#5004 slowest failed CI cases (172.9 s, 136.2 s, 113.9 s in `motion-baseline.md`) were not run in this compact pass and still need post-#5004 measurement before claiming Item 1's wall-time impact.

## Remaining open optimization research threads (handover audit)

Compiled from [render-gpu-inventory.md](../performance/render-gpu-inventory.md), [render-findings.md](../performance/render-findings.md), [scaffold-cli-startup.md](../performance/scaffold-cli-startup.md), [motion-core.md](../architecture/motion-core.md), [motion-everyday-round1.md](../performance/motion-everyday-round1.md), and `.wiki/oss/*.md`:

- Arm solver pattern coincidence rate (Item 3, `plan.md`): frequency at which consecutive convexifications keep identical active-side sparsity in `prepareHumanArmTrajectoryQuadratic` is unmeasured; determines whether cross-convexification symbolic reuse pays off beyond q-only penalty updates.
- Body-fit trust box vs `NEAR` contact window ([motion-core.md:23](../architecture/motion-core.md)): scaling the box to radians-in-degrees (5.7) let a step jump past the 4 cm `NEAR` band (`HumanMountOnPlan` stirrup 6.6 mm inside arch); open question is per-variable box sizing from `NEAR` and lever arm, or widening `NEAR` with the box, alongside Item 7's 0.01 vs 0.1 box measurement.
- Lazy kernel preparation (`??=`) payoff ([motion-core.md:29-31](../architecture/motion-core.md), [precompute-sampling.md](../oss/precompute-sampling.md)): 40 remaining `motion-core` sites plus archetype producers violate prepare-then-sample, with no in-process microbenchmark yet isolating hoisted vs lazy cost.
- Finite-difference caller hotness (Item 4, `plan.md`): `prepareHumanArmReachAttitude` (`n = 2`) and `prepareReadHumanCarriedCouplingFit` (`n = 6`, hand-rolled central differences) have unmeasured share of real production prep time.
- Stance planner per-stance cost ([motion-everyday-round1.md:25-27](../performance/motion-everyday-round1.md)): `Mat.pushUp` (3.4 s/set) and `Mat.sidePlank` (8 s/side) are dominated by `Terrain.support` fitting `2N + 4` to `2N + 6` stances per set; per-stance fit cost has not been profiled in isolation.
- Render collision per-proxy cost ([render-findings.md](../performance/render-findings.md) F2): the duplicated proxy placement is one function, an existing pair is found by an integer key (0358d282ff), and the per-frame topology records, repeated witness proofs and per-call closures are gone. The broadphase tree is not the cost. At 20 actors observe costs about three times sync (render-perf's 12:16 profile). A paired benchmark on one machine at 20 actors measured sync p50 35.2 to 27.6 ms, observe p50 117.9 to 89.5 ms and CPU 18.2 to 15.6 s (#4981, commit 5da6fb72dd; [render-findings.md](../performance/render-findings.md) F2 holds the run); #4981's `bench-basketball` lives outside this checkout (#4850, #4985).
- Render clone exclusions ([render-findings.md](../performance/render-findings.md) F1): a clone resolves its recorded parts through `userData[RECORDED_PART]`. The in-repo `collision-sync` workload already includes the fix and has no measurement from before it, so the delta on #4981's `motion=82.71 ms/f` stays unmeasured. F5 is closed: exact contact is clear by render's contract, and `mountInspectorScene.test.ts` runs again.
- GPU offload ([render-gpu-inventory.md](../performance/render-gpu-inventory.md) rows 3 and 12) is closed. Cross-frame readback overlap is applied (#4982, F3): `campaign-cli-startup` drew 450 frames in 83.6 s (48447809859) against 121.4 s without it (48434399042), one run each. Contact-sheet assembly stays on the CPU: the capture host reads every still back to write it as a PNG, so a GPU reduction would add a draw and a readback per cell.
- CLI and packaging deltas pending green CI ([scaffold-cli-startup.md](../performance/scaffold-cli-startup.md)): lazy command imports and compile cache (`71b264b2fd`), Vite dev-server draw page (`bf0af0b92f`, #5039), ES-build dedup (`74670dcd0a`, `53be09d1be`, `c39a0df988`, #5026/#5040) all await a green `campaign-cli-startup` CI run (plus fixing the base-side `ERR_UNSUPPORTED_DIR_IMPORT` harness error); `interface`'s `default` flip and CommonJS-only SDK ES builds remain open under #5026.
