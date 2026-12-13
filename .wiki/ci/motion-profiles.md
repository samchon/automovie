# What the motion profiles establish

Prioritize preparation. The data support investigating repeated target searches. They do not identify which solver ran, count its iterations or show that a moving partner caused recursion.

## Baseline on December 13, 2026

[Run 49112399601](https://github.com/samchon/automovie/actions/runs/49112399601) used PR head `b8e97626e7` and merge `de441078d0b083780889e5efe821819a371f381c`. The [combined artifact](https://github.com/samchon/automovie/actions/runs/49112399601/artifacts/16676281200) has 1,037 distinct IDs and positions across 16 shards. The [report failed](https://github.com/samchon/automovie/actions/runs/49112399601/job/151080348442) because the [gate](https://github.com/samchon/automovie/blob/b8e97626e7/website/build/profileReport.mts) requires every row to finish within budget.

Of 396 completed takes, 357 met the budget and 39 exceeded it. Preparation alone exceeded film length in 38. In `scene:sorting-recycling:2`, preparation took 7,605.73 ms and sampling added 55.94 ms against 7,655.84 ms of film. No take averaged above the 24 fps frame budget. The artifact contains no individual frame distribution. See the [motion breakdown](../performance/motion-cost-plan.md) and [engine stage distributions](../performance/engine-cost-plan.md).

The [original worker](https://github.com/samchon/automovie/blob/b8e97626e7/website/build/profileWorker.ts) reported elapsed time alone for 396 refusals and 21 timeouts. Eight refusals carried an error message from an exception. A timeout censored the observation at about 120 seconds. Neither the failing stage nor the remaining work can be recovered from these rows. The 224 missing rows never ran.

## How much faster must preparation become?

Use the [candidate decisions](../optimization/plan.md) to select changes. The table below asks how much improvement would matter if it applied uniformly. It makes no assumption that a particular change will deliver that improvement.

For each of the 396 completed rows in [artifact 16676281200](https://github.com/samchon/automovie/actions/runs/49112399601/artifacts/16676281200), divide preparation time by the factor below and leave sampling unchanged. Apply the [original check](https://github.com/samchon/automovie/blob/b8e97626e7/website/build/profileWorker.ts) at [24 fps](../../gallery/src/takes/FILM_FPS.ts). A row stays slow if its mean frame cost exceeds 41⅔ ms or if its positive film duration is shorter than the two stages combined. Exclude packing, setup, parallel execution and all 641 incomplete rows.

| Preparation factor | Sum of preparation and sampling | Combined speedup | Still slow | Newly within budget |
| --- | ---: | ---: | ---: | ---: |
| Observed | 1,737.42 s | 1.00× | 39 | 0 |
| 1.25× | 1,404.59 s | 1.24× | 31 | 8 |
| 2× | 905.34 s | 1.92× | 14 | 25 |
| 4× | 489.30 s | 3.55× | 2 | 37 |

At 4×, `scene:wine-toast:2` and `scene:driving-a-screw:2` still exceed the budget. The totals sum work across individual runs. They cannot predict the wall time of CI or the number of refusals a change will fix.

### Partial comparison at 22:40 KST on December 13

The first five available shards of [run 49115520550](https://github.com/samchon/automovie/actions/runs/49115520550) used merge `2c6d358386` for head `6e5eef9ea8`. Shards 4, 5, 6, 9 and 14 contained 324 rows. Match completed rows to the baseline by ID, frame count and duration. Across the 89 matches, preparation rose from 212.67 to 248.59 s and sampling rose from 11.31 to 11.96 s. Preparation fell from 23.94 to 12.48 s for `scene:driving-a-screw:2` but rose from 19.13 to 23.48 s for `trial:sidePlank` and from 10.64 to 21.44 s for `trial:pushUp`.

Early shards favor work that finished first. The builds also differ in fixtures, instrumentation and runner load. These observations warrant a paired rerun on one host. They establish neither a gain nor a regression caused by the proposed algorithm.

## Comparing the next run

[Run 49115520550](https://github.com/samchon/automovie/actions/runs/49115520550) started on `6e5eef9ea8`. At 22:32 KST no shard artifact was available. The local inventory inspection at 22:25 KST before the push listed 1,038 rows. Its 884 executable cases included staged alternatives alongside the original trials. It left 111 names needing fixtures, 37 [entity laws without standalone takes](../../gallery/src/scenes/data/UNSTAGED_ENTITY_LAWS.ts) and six [planned scenes](../../gallery/src/scenes/data/SCENES_PLANNED.ts). A name appearing in a composition does not prove execution reached it.

Check these changes before claiming a speedup.

| Change | Comparison rule |
| --- | --- |
| [Inventory](../../website/build/profileWorker.ts) includes canonical aliases, mutual parts and [staged fixtures](../../website/build/profileFixtures.ts). | Check one revision, one total and each position exactly once within a run. Across runs join by ID and verify seed, bodies, actions, targets, schedule and frame rate. Positions move. Report changed inputs separately. |
| [Human](../../gallery/src/takes/package/TakeCompute.ts) and [entity](../../gallery/src/takes/package/takeEntityMotion.ts) observers move setup across stage boundaries. | The earlier human sampling interval included display and textile setup. Reprofile both implementations with one observer before attributing a stage delta to motion code. Control worker reuse and body cache state. |
| [Worker messages](../../website/build/profile.mts) retain the last observed stage, and exceptions now have their own verdict. | A stage can include multiple operations. Recording includes streamed packing. The interrupted interval includes message latency. Keep incomplete costs separate from finished timings and report counts without a stage marker. |
| [Unit timings](../../.github/workflows/test-run.yml) cover entire assertions. | Use passing and failing durations to select workloads. Attribute time to an action only after measuring its preparation and reads separately. The cancelled [baseline test run](https://github.com/samchon/automovie/actions/runs/49112399464) supplied no motion test artifact. |

## Experiment to distinguish construction from search

Use [wine-toast](../../gallery/src/scenes/data/SCENES_GESTURES.ts) take 2 to separate the pair's clink from the four-person meeting at an authored world point. The baseline spent 31,674.94 ms preparing the entire take, 8.04 times its film length. Its four pickups and both meetings share that total.

The four-person meeting already fixes its position. [Each role](../../packages/motions/src/internal/coupled-choreography/humanSocialToastOfFour.ts) passes the same point through [fistBump](../../packages/motions/src/internal/coupled-choreography/humanSocialFistBump.ts). [Preparation](../../packages/motions/src/internal/partner-contact/prepareHumanHighFive.ts) requests the shared meeting first, keeps its orientation and timing, substitutes the authored position and assigns a frozen goal. Count how often the shared frame is built and how often the arm is fitted separately. Skipping the meeting outright would discard the orientation and timing. Include `trial:inchworm` as a slow single-performer control and a matched infeasible contact to exercise refusal.

1. On one revision, keep the original solver as the control. Record inclusive and exclusive time, calls, distinct input sets, candidate counts and iteration limits for target resolution, curve construction, contact fitting, collision checks and fallback. Separate repeated evaluations of one fixed target from required evaluations at distinct event times.
2. In the comparison arm resolve the partner's prepared trajectory at the agreed contact time once. Bind the target in the correct frame. Construct only the keys required by entry, contact, release, support changes and clearance. A change of curvature alone need not be a key. If the meeting time or either trajectory depends on the other participant, isolate that coupled interval and count any bounded solve.
3. Hold the inputs fixed while varying sample density. Read late, early and repeated times directly and compare with sequential reads. Count preparation calls and prior-frame advances per read. Vary key count and participant count separately. Zero replay establishes independent access for those inputs. It leaves the cost of locating a segment and evaluating its dependencies to measure.
4. Alternate control and comparison order across repeated runs with the same cache conditions. Report per-case median, tail, maximum and failure counts. Require unchanged event timing, contact and speed limits, collision, joint range, custody, continuity and refusal checks. Keep a slower or newly refused result in the comparison.

Accept repeated target search as a cause only where removing those calls lowers exclusive preparation cost and end-to-end time under the same checks. If the target is already fixed and fits still dominate, measure the [remaining constraints](../optimization/plan.md) before changing target resolution. The CI baseline alone cannot establish constant-time sampling or a universal closed form.
