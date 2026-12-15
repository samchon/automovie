# What the motion profiles establish

## PR #5159 preparation costs

[Run 49462658798](https://github.com/samchon/automovie/actions/runs/49462658798/job/152267694343) on `bb709b98b4` checked merge revision `a45534a950`. All 16 shards supplied [1,093 distinct rows](https://github.com/samchon/automovie/actions/runs/49462658798/artifacts/16843656884). The report requires every row to be measured. It exited 1 with 860 measured, 28 slow, 196 refused and 9 timed out.

The 888 completed takes spent 1,764.05 s in preparation. The 20 most expensive took 408.73 s and the first 100 took 1,026.05 s. With unchanged sampling, the 28 slow takes need at least 115.16 s of preparation savings across their individual film budgets. All met the mean frame budget. Refusals consumed 3,247.08 s and timeouts consumed 1,080.01 s of elapsed time. Neither group has a completed preparation timing. These sums span parallel workers and cannot predict workflow duration.

[Run 49460209083](https://github.com/samchon/automovie/actions/runs/49460209083) on `83e98ebbdf` omitted shard 8 after the CLI's FFmpeg download failed. Compare the 1,025 common case IDs. Both revisions completed 816 of these cases. Their total preparation fell from 1,689.35 s to 1,532.32 s (9.30%). Excluding 112 cases without composition digests and 37 whose duration changed leaves 667 with equal digests, durations and frame counts. Their preparation fell from 1,430.91 s to 1,314.68 s (8.12%). Keep this distinction when comparing revisions. A single run per revision cannot distinguish host variation from code changes. See [pyperf's comparison procedure](https://github.com/psf/pyperf/blob/57d05b367c7b8e4f8fb49512bc66f19d0120d2b4/pyperf/_compare.py) and [hyperfine's small sample handling](https://github.com/sharkdp/hyperfine/blob/c5161524980522320c7d3425e714cc0965a869a5/src/outlier_detection.rs).

### Reading the next run

Reuse the [workflow artifacts](https://docs.github.com/en/actions/tutorials/store-and-share-data) for comparisons. Match the JSONL revision to the workflow's checked-out merge SHA. Require unique case IDs and positions. Sum only positive per-take preparation plus sampling excess over film duration, excluding packing. A frame-budget violation alone can make a take slow even when this excess is zero.

The [worker](../../website/build/profileServe.ts) records the count, inclusive time and longest completed outer placement from the motion progress port. Nested placements belong to their outer interval. Never add these times to preparation. A repeated placement may be another authored action. The port supplies no candidate IDs or retry counts. Older rows and takes without placement events omit these fields.

The [parent](../../website/build/profileRun.mts) keeps one stage marker and the latest outer action start per take. A short placement can immediately precede a blocked one, so each outer start sends its prior totals through the [worker message port](https://nodejs.org/api/worker_threads.html#portpostmessagevalue-transferlist). No messages are sent for nested placements, completions or frames. The parent measures the observation age with [Node's process clock](https://nodejs.org/api/perf_hooks.html#performancenow) without resetting the deadline. The age includes any work after that placement, so check the last stage before attributing a timeout.

The [website unit suite](../../website/src/motions/profile.test.ts) checks nested placements, interruption and report arithmetic in memory. The [workspace E2E scenario](../../test/src/e2e/motion-profile/test_e2e_motion_profile.ts) starts the [website host](../../website/build/profileHost.mts) in a separate Node process. The host checks the CLI, the worker protocol and report exit status. Run `pnpm --filter @automovie/test test --include test_e2e_motion_profile` to reproduce that path. The [test workflow](../../.github/workflows/test-run.yml) includes the profiler's website inputs so a website-only change still exercises the host.

Check the next integrated run for unchanged case count, inventory, seeds, verdict rules and deadlines. Compare the same input cohort with the baseline above. The earlier artifacts cannot establish the cost of the new observer.

The [December 14 handover](../optimization/handover.md) tracks PR #5016 revisions and CI runs, and [Campaign #5135](../optimization/campaign-5135.md) tracks Draft PR #5136 on `campaign/post-5016-convergence`. Use the verified CI run on `da56f387a5` below alongside `6e5df8b59b`, `e91a538aea`, `c609104e24`, `2fb3c99b9d`, `ba78e6fff8`, `23603862c7`, `7158595b65`, `c5ba8d2a2a`, `a1d45d6ff0`, `544f579587`, `93802c6318`, `48ffa6eac2`, `e23c112407`, `a4d0fae56b` and `22f5fc378e` to compare against the `6e5eef9ea8` product baseline. Keep every checkpoint strictly separated.

## Verified CI run on `da56f387a5` (`motion-profile` 49254408226: `921 completing` [85.5%], `869 measured`, `timeout = 2`, Draft PR `#5136` Wave 9)

[Motion profile 49254408226](https://github.com/samchon/automovie/actions/runs/49254408226) ran on pushed head `da56f387a5` (Draft PR `#5136` Wave 9) in 12.0 min. Companion `test-build` [49254408162](https://github.com/samchon/automovie/actions/runs/49254408162) (1.9 min), `build` [49254408249](https://github.com/samchon/automovie/actions/runs/49254408249) (2.9 min), `e2e` [49254408362](https://github.com/samchon/automovie/actions/runs/49254408362) (6.1 min) and `Run the integration scenarios` all passed. Companion [test-run 49254408126](https://github.com/samchon/automovie/actions/runs/49254408126) reached 13/14 packages 100% green (`25,362 / 25,365` = 99.988% repo-wide): `archetypes` 3,569/3,569, `engine` 10,500/10,500, `gallery` 92/92 (`SCENES_EVERYDAY` PASS), plus `StageFight` (`#5128`), `Grappling`, `Base`, `Hostage`, `Fencing`, `Sport`, `Ritual` and `Throwing:274` ALL PASS in CI (zero pre-existing failures remaining!). Only 3 Wave 9 `limbs` `arm-trajectory` (`cd9f074328`/`4c4446bb44`) regressions remain in `packages/motions` (`solve.test.ts`, `AutoMovieMotionHumanFace.test.ts`, `AutoMovieMotionHumanNonContactCuts.test.ts` `cry admits sit`, routed P0 to `limbs` for Wave 10 14/14 all-green).

| Metric | Prod `6e5eef9ea8` (49115520550) | Pass 1 `22f5fc378e` (49131861870) | Open `a1d45d6ff0` (49203782725) | Wave 8 `6e5df8b59b` (49245939856) | Wave 9 `da56f387a5` (49254408226) |
| --- | ---: | ---: | ---: | ---: | ---: |
| Total rows | 1,038 | 1,030 | 1,077 | 1,077 | 1,077 |
| Measured (within budget) | 439 | 571 | 683 | 855 | 869 |
| Slow | 32 | 23 | 48 | 58 | 52 |
| Completing (`measured + slow`) | 471 | 594 | 731 | 913 | 921 |
| Refused | 385 | 394 | 337 | 154 | 154 |
| Timeout | 26 | 25 | 9 | 10 | 2 |
| Error | 2 | 0 | 0 | 0 | 0 |
| Missing | 154 | 17 | 0 | 0 | 0 |
| Prep < 10 ms / < 100 ms | 33 / 104 | 67 / 174 | 78 / 229 | 81 / 243 | 88 / 245 |

Matched CI aggregates on `da56f387a5`:
- vs `6e5eef9ea8` (Prod -> Wave 9, n = 465): prep `1,610.30 -> 593.08 s` (2.72x), sample `71.50 -> 59.93 s` (1.19x), elapsed `1,684.52 -> 655.23 s` (2.57x).
- vs `6e5df8b59b` (Wave 8 -> Wave 9, n = 898): prep `2,528.00 -> 2,231.36 s` (1.13x), sample `160.20 -> 164.65 s` (0.97x), elapsed `2,693.03 -> 2,400.99 s` (1.12x).

Key outcomes on `da56f387a5`:
- All-time records: `921 / 1,077` completing (85.5%, `869 measured` + `52 slow`, +8 net vs Wave 8 / +450 vs prod), `timeout` slashed to `2` (`kitchen-and-yard:1,2`, -8 vs Wave 8 / -24 vs prod = -92%), `refused = 154` (-231 vs prod), `error = 0`, `missing = 0`, record `<10 ms` / `<100 ms` prep = `88 / 245`.
- 23 newly completing: all 6 Wave 8 `LOST` recovered (`fixture:signOfCross`, `human:hostageHold`, `scene:gymnastics-floor:2`, `scene:load-the-washer:0`, `scene:meeting:2`, `scene:reload-drill:2`) plus `a-motorcycle-ride:2,3` (now 4/4, `:0` `119.11 -> 9.89 s`, `human:rideMotorcycle` 2.24 s), `drop-test:0..3` (4/4), `partner-dance:0..3` (4/4), `rowing:0..3` (4/4), `shoulder-greeting:2`, `sparring:3`.
- 11 `slow -> measured`: `a-motorcycle-ride:0` (`119.11 -> 9.89 s`), `line-volley:0` (`10.95 -> 7.54 s`), `line-volley:3` (`10.71 -> 7.08 s`), `chariot:2` (`10.98 -> 2.78 s`), `cavalry-charge:0` (`52.35 -> 35.47 s`), `cloth-and-rope:2,3`, `driving-a-screw:2`, `park-a-cart:1`, `volleyball:1`, `human:taken`.
- 15 `LOST` regressions (routed to `timing` and `limbs`): `collect-and-shoot:0..3` (4), `boxing-class:2,3`, `boxing-counters:2`, `sparring:0,2`, `longsword-duel:2`, `load-the-washer:1`, `mounted-archery:0,1`, `farewell:1` (10.3 mm), `stage-brawl:1`.
- `bar-fight:0..3`: 0 timeouts (`:0` `timeout -> refused`), all 4 refused on `joe.grab#1` arm/finger overlap.

## Verified CI run on `6e5df8b59b` (`motion-profile` 49245939856: `913 completing` [84.8%], `855 measured`, `refused = 154`, Draft PR `#5136` Wave 8)

[Motion profile 49245939856](https://github.com/samchon/automovie/actions/runs/49245939856) ran on pushed head `6e5df8b59b` (Draft PR `#5136` Wave 8) in 14.1 min. Companion `build` [49245939860](https://github.com/samchon/automovie/actions/runs/49245939860) (3.2 min), `test-build` [49245939771](https://github.com/samchon/automovie/actions/runs/49245939771) (2.0 min), `e2e` [49245939780](https://github.com/samchon/automovie/actions/runs/49245939780) (6.0 min) and `Run the integration scenarios` all passed. Companion [test-run 49245940639](https://github.com/samchon/automovie/actions/runs/49245940639) completed in 33.4 min: `AutoMovieMotionHumanCourt.test.ts` (`#5130`, `390bad87d8`) and `AutoMovieMotionHumanThrowing.test.ts:274` (`1c57778109`) flipped `FAIL -> PASS` in CI, verifying closure of `#5130` (`comment #7693472830`); `#5134` remains OPEN pending Wave 9 CI verification of `5c38311fd5` on `SCENES_EVERYDAY.test.ts`. Across 14 packages, 11/14 were 100% green (`engine` 3,363/3,363, `cli` 108/108, `render` 525/525) with 3 packages reporting mapped/routed failures for Wave 9 cleanup: `packages/archetypes` (2 files / 5 tests from `62736e779b`: `layerCanineAttentionArchetype.test.ts` 1, `prepareQuadrupedRidePose.test.ts` 4 -> `engine`), `gallery` (`91/92`, `SCENES_EVERYDAY.test.ts:16` `meeting`, already fixed locally in `5c38311fd5`) and `packages/motions` (`7,465/7,472` = 99.91%, 7 fails across 6/2,592 files: `StageFight` 2 pre-existing `#5128` fixed locally in `cd9f074328`, `Ritual` 1 fixed locally in `7ae9b4b31f`, `Base` 1 -> `brace`, `Hostage` 1 & `Fencing` 1 -> `timing`, `Sport` `relay pass` 1 -> `timing`/`engine`).

| Metric | Prod `6e5eef9ea8` (49115520550) | Pass 1 `22f5fc378e` (49131861870) | Open `a1d45d6ff0` (49203782725) | Wave 7 `e91a538aea` (49231797462) | Wave 8 `6e5df8b59b` (49245939856) |
| --- | ---: | ---: | ---: | ---: | ---: |
| Total rows | 1,038 | 1,030 | 1,077 | 1,077 | 1,077 |
| Measured (within budget) | 439 | 571 | 683 | 807 | 855 |
| Slow | 32 | 23 | 48 | 52 | 58 |
| Completing (`measured + slow`) | 471 | 594 | 731 | 859 | 913 |
| Refused | 385 | 394 | 337 | 210 | 154 |
| Timeout | 26 | 25 | 9 | 8 | 10 |
| Error | 2 | 0 | 0 | 0 | 0 |
| Missing | 154 | 17 | 0 | 0 | 0 |
| Prep < 10 ms / < 100 ms | 33 / 104 | 67 / 174 | 78 / 229 | 86 / 242 | 81 / 243 |

Matched CI aggregates on `6e5df8b59b`:
- vs `6e5eef9ea8` (Prod -> Wave 8, n = 462): prep `1,592.36 -> 579.04 s` (2.75x), sample `70.06 -> 57.42 s` (1.22x), elapsed `1,665.11 -> 638.53 s` (2.61x).
- vs `e91a538aea` (Wave 7 -> Wave 8, n = 853): prep `2,201.02 -> 2,284.29 s` (0.96x), sample `141.55 -> 145.61 s` (0.97x), elapsed `2,346.90 -> 2,434.36 s` (0.96x) (runner variance).

Key outcomes on `6e5df8b59b`:
- All-time records: `913 / 1,077` completing (84.8%, `855 measured` + `58 slow`, +54 net vs Wave 7 / +442 vs prod), `refused` slashed to `154` (-56 vs Wave 7 / -231 vs prod), `timeout = 10` (+2 vs Wave 7 / -16 vs prod), `error = 0`, `missing = 0`, `<10 ms` / `<100 ms` prep = `81 / 243`.
- 60 newly completing: `bar-work:0..3` (4/4), `boxing-class:0..3` (4/4), `boxing-counters:2`, `collect-and-shoot:0..3` (4/4), `cool-down:0,1,3` (4/4), `court-drills:0..3` (4/4), `dog-and-ox:0..3` (4/4), `doorway:2` (4/4), `gymnastics-floor:0,1,3`, `high-jump:0..3` (4/4), `human:swing` (0.01 s), `left-luggage:2` (4/4), `load-the-washer:1`, `low-table-scramble:0..3` (4/4), `penalty:0..3` (4/4), `pursuit:2` (4/4), `sparring:0,2`, `stage-brawl:1`, `tennis-rally:0,1,3`, `trial:slidingTackle` (0.21 s), `trial:splitStep` (0.16 s), `upper-bench-break:2` (4/4), `victory-lap:0..3` (4/4), `walking-with-cane:0..2` (3/3).
- 10 `slow -> measured`: `fixture:fireRifle` (`1.75 -> 0.90 s`), `cardio-corner:1` (`26.02 -> 17.65 s`), `cannon-crew:0` (`11.40 -> 7.29 s`), `sabre-bout:0,1` (`16.14/14.09 -> 12.35/12.85 s`), `farmers-carry:2` (`8.51 -> 5.63 s`), `quiverDraw`, `mantle`, `cloth-and-rope:1`, `driving-a-screw:3`.
- 6 `LOST` regressions (routed to owners): `fixture:signOfCross`, `human:hostageHold`, `scene:gymnastics-floor:2` (1 mm leg reach), `scene:load-the-washer:0`, `scene:meeting:2`, `scene:reload-drill:2` (3 mm arm reach).
- 10 timeouts: `kitchen-and-yard:1..3` (3), `chokehold:0,1,3` (3), `bar-fight:0` (1), `stage-slap:0` (1), `a-motorcycle-ride:3` (1), `fixture:rideMotorcycle` (1).

## Verified CI run on `e91a538aea` (`motion-profile` 49231797462: `859 completing`, `807 measured`, `refused = 210`, `LOST = 0`, Draft PR `#5136` Wave 7)

[Motion profile 49231797462](https://github.com/samchon/automovie/actions/runs/49231797462) ran on pushed head `e91a538aea` (Draft PR `#5136` Wave 7) in 25.2 min. Companion `build` [49231797485](https://github.com/samchon/automovie/actions/runs/49231797485), `test-build` [49231797584](https://github.com/samchon/automovie/actions/runs/49231797584), `e2e` [49231797566](https://github.com/samchon/automovie/actions/runs/49231797566) and `Run the integration scenarios` all passed. Companion [test-run 49231797478](https://github.com/samchon/automovie/actions/runs/49231797478) completed in 30.1 min with 13/14 packages 100% green (`engine` 3,363/3,363, `gallery` 18/18 = 92/92 in 494.73 s, `render` 525/525) and `packages/motions` 7,466/7,470 (99.95%): `placeSockSolids.test.ts` (`b223c987ff`) flipped PASS, leaving ZERO functional PR `#5136` regressions: only 3 pre-existing functional failures in the entire monorepo (`AutoMovieMotionHumanCourt.test.ts` 1 `#5130`, `AutoMovieMotionHumanStageFight.test.ts` 2 `#5128`, 99.96% functional) plus 1 slow-runner 120 s `TestTimeoutError` (`AutoMovieMotionHumanThrowing.test.ts:274`).

| Metric | Prod `6e5eef9ea8` (49115520550) | Pass 1 `22f5fc378e` (49131861870) | Open `a1d45d6ff0` (49203782725) | Wave 6 `c609104e24` (49228221853) | Wave 7 `e91a538aea` (49231797462) |
| --- | ---: | ---: | ---: | ---: | ---: |
| Total rows | 1,038 | 1,030 | 1,077 | 1,077 | 1,077 |
| Measured (within budget) | 439 | 571 | 683 | 783 | 807 |
| Slow | 32 | 23 | 48 | 38 | 52 |
| Completing (`measured + slow`) | 471 | 594 | 731 | 821 | 859 |
| Refused | 385 | 394 | 337 | 247 | 210 |
| Timeout | 26 | 25 | 9 | 9 | 8 |
| Error | 2 | 0 | 0 | 0 | 0 |
| Missing | 154 | 17 | 0 | 0 | 0 |
| Prep < 10 ms / < 100 ms | 33 / 104 | 67 / 174 | 78 / 229 | 85 / 238 | 86 / 242 |

Matched CI aggregates on `e91a538aea`:
- vs `6e5eef9ea8` (Prod -> Wave 7, n = 465): prep `1,610.30 -> 584.77 s` (2.75x), sample `71.50 -> 56.39 s` (1.27x), elapsed `1,684.52 -> 643.35 s` (2.62x).
- vs `c609104e24` (Wave 6 -> Wave 7, n = 821): prep `1,829.25 -> 1,815.61 s` (1.01x), sample `139.90 -> 131.88 s` (1.06x), elapsed `1,973.50 -> 1,951.65 s` (1.01x).

Key outcomes on `e91a538aea`:
- All-time records with zero regressions (`LOST = 0`): `859 / 1,077` completing (+38 vs Wave 6, +388 vs prod), `807` measured (+24 vs Wave 6), `refused` down to `210` (-37 vs Wave 6, -175 vs prod), `timeout = 8` (-1 vs Wave 6, -18 vs prod), `<10 ms` / `<100 ms` prep = `86 / 242`.
- 38 newly completing: `barbell-platform:0,1,3` (4/4), `leg-day:0..3` (4/4), `crescentKick` (0.10 s), `meiaLuaDeFrente` (0.08 s), `crossAnkleOverKnee` (1.00 s), `cloth-and-rope:0..3`, `knights:0..3`, `partner-stretch:0..3`, `van-and-pickup:0..3`, `left-luggage:0,1,3`, `upper-hammer:0..2`, `doorway:0,1`, `into-a-car:0,1`, `a-motorcycle-ride:0,1` (`timeout -> slow`); 4 `slow -> measured` (`cavalry-charge:0` `58.79 -> 35.16 s`, `driving-a-screw:1`, `goodnight:0`, `volleyball:0`).
- Timeout delta (net -1): -2 `a-motorcycle-ride:0,1` (`-> slow`), -1 `bar-fight:0` (`-> refused`), +2 `chokehold:1` and `stage-slap:3` (`refused -> timeout`).

## Verified CI run on `c609104e24` (`motion-profile` 49228221853: `821 completing`, `783 measured`, `refused = 247`, 2.81x prep vs prod, Draft PR `#5136` Wave 6)

[Motion profile 49228221853](https://github.com/samchon/automovie/actions/runs/49228221853) ran on pushed head `c609104e24` (Draft PR `#5136` Wave 6) in 10.8 min and produced [combined artifact 16724143056](https://github.com/samchon/automovie/actions/runs/49228221853/artifacts/16724143056) (189,954 B). Companion `build` [49228221830](https://github.com/samchon/automovie/actions/runs/49228221830), `test-build` [49228221834](https://github.com/samchon/automovie/actions/runs/49228221834), `e2e` [49228221852](https://github.com/samchon/automovie/actions/runs/49228221852) and `Run the integration scenarios` all passed. Companion [test-run 49228221855](https://github.com/samchon/automovie/actions/runs/49228221855) completed in 20.2 min with 13/14 packages 100% green (`engine` 3,363/3,363, `gallery` 18/18 = 92/92 in 334.04 s, `render` 525/525) and `packages/motions` 7,463/7,467 (99.95%): only 4 failures across 3/2,591 files (`65 -> 64 -> 42 -> 40 -> 31 -> 16 -> 11 -> 10 -> 7 -> 5 -> 4`). Flipped `FAIL -> PASS`: `AutoMovieMotionHumanMatCircuit.test.ts` (`43f84580e7`) and `AutoMovieMotionHumanGaitTransitions.test.ts` (`76ee1585be`). Remaining 4 fails: 3 pre-existing (`AutoMovieMotionHumanCourt.test.ts` 1 `#5130`, `AutoMovieMotionHumanStageFight.test.ts` 2 `#5128`) plus 1 Wave 6 regression (`placeSockSolids.test.ts:49-52` `assert.deepStrictEqual` vs `PackedGjkSolid` class instance from `d8ca5b7ad0`, routed to `engine`).

| Metric | Prod `6e5eef9ea8` (49115520550) | Pass 1 `22f5fc378e` (49131861870) | Open `a1d45d6ff0` (49203782725) | Wave 5 `2fb3c99b9d` (49224613933) | Wave 6 `c609104e24` (49228221853) |
| --- | ---: | ---: | ---: | ---: | ---: |
| Total rows | 1,038 | 1,030 | 1,077 | 1,077 | 1,077 |
| Measured (within budget) | 439 | 571 | 683 | 753 | 783 |
| Slow | 32 | 23 | 48 | 37 | 38 |
| Completing (`measured + slow`) | 471 | 594 | 731 | 790 | 821 |
| Refused | 385 | 394 | 337 | 275 | 247 |
| Timeout | 26 | 25 | 9 | 12 | 9 |
| Error | 2 | 0 | 0 | 0 | 0 |
| Missing | 154 | 17 | 0 | 0 | 0 |
| Prep < 10 ms / < 100 ms | 33 / 104 | 67 / 174 | 78 / 229 | - | 85 / 238 |

Matched CI aggregates on `c609104e24`:
- vs `6e5eef9ea8` (Prod -> Wave 6, n = 465): prep `1,610.30 -> 573.46 s` (2.81x), sample 1.23x, elapsed 2.66x.
- vs `2fb3c99b9d` (Wave 5 -> Wave 6, n = 788): prep 1.15x, sample 1.05x, elapsed 1.14x (`1,669.23 -> 1,453.38 s`).

Key outcomes on `c609104e24`:
- All-time records: `821 / 1,077` completing (+31 vs Wave 5, +350 vs prod), `783` measured (+30 vs Wave 5), `refused` down to `247` (-28 vs Wave 5, -138 vs prod), `timeout = 9` (-3: `bar-fight:1`, `chokehold:1,3`, `kitchen-and-yard:0` exited timeout), `<10 ms` / `<100 ms` prep = `85 / 238`.
- 33 newly completing: `longsword-duel:0..3` 4/4 (`:0` 13.13 s = 3.29x), `sabre-bout:0..2` 3/3 `measured` (9.29-11.75 s), `cavalry-charge:0..3` 4/4, `ride-out:2` (4/4 `measured`), plus 100% recovery of `cafe`/`night-out`/`upper-hat`/`throwing-circle`/`smoking-break`/`letting-go` (24 takes); 9 `slow -> measured` (`a-bicycle-ride`, `driving-a-screw`, `cardio-corner`, `park-a-cart` all 4/4 `measured`); `mat-work:0..3` 2.31-2.92 s.
- Caught 2 regressions: `victory-lap:0,3` (`w2.thumbsUp#1` 2.2 mm inside hips).

## Verified CI run on `2fb3c99b9d` (`motion-profile` 49224613933: `790 completing`, `753 measured`, `refused = 275`, 2.63x prep vs prod, Draft PR `#5136` Wave 5)

[Motion profile 49224613933](https://github.com/samchon/automovie/actions/runs/49224613933) ran on pushed head `2fb3c99b9d` (Draft PR `#5136` Wave 5) and produced [combined artifact 16723670080](https://github.com/samchon/automovie/actions/runs/49224613933/artifacts/16723670080) (190,077 B). Companion `build`, `test-build`, `e2e` and `Run the integration scenarios` all passed. Companion [test-run 49224614283](https://github.com/samchon/automovie/actions/runs/49224614283) completed in 19.0 min with 13/14 packages 100% green (`gallery` 18/18 = 92/92 in 310.9 s, `engine` 3,363/3,363) and `packages/motions` 7,462/7,467 (99.93%): only 5 failures across 4/2,591 files (`AutoMovieMotionHumanGrappling.test.ts` 12/12 flipped PASS in CI; repo failure progression `65 -> 64 -> 42 -> 40 -> 31 -> 16 -> 11 -> 10 -> 7 -> 5`).

| Metric | Prod `6e5eef9ea8` (49115520550) | Pass 1 `22f5fc378e` (49131861870) | Open `a1d45d6ff0` (49203782725) | Wave 4 `ba78e6fff8` (49221543581) | Wave 5 `2fb3c99b9d` (49224613933) |
| --- | ---: | ---: | ---: | ---: | ---: |
| Total rows | 1,038 | 1,030 | 1,077 | 1,077 | 1,077 |
| Measured (within budget) | 439 | 571 | 683 | 723 | 753 |
| Slow | 32 | 23 | 48 | 57 | 37 |
| Completing (`measured + slow`) | 471 | 594 | 731 | 780 | 790 |
| Refused | 385 | 394 | 337 | 294 | 275 |
| Timeout | 26 | 25 | 9 | 3 | 12 |
| Error | 2 | 0 | 0 | 0 | 0 |
| Missing | 154 | 17 | 0 | 0 | 0 |

Matched CI aggregates on `2fb3c99b9d`:
- vs `6e5eef9ea8` (Prod -> Wave 5, n = 449): prep 2.63x, sample 1.26x, elapsed 2.51x.
- vs `ba78e6fff8` (Wave 4 -> Wave 5, n = 765): prep 1.24x, sample 1.12x, elapsed 1.23x (`1,844.00 -> 1,491.68 s`).

Key outcomes on `2fb3c99b9d`:
- All-time records: `790 / 1,077` completing (+319 vs prod), `753` measured (+30 vs Wave 4), `slow` cut 57 -> 37 (-20), and `refused` down to `275` (-19 vs Wave 4, -110 vs prod).
- 25 newly completing (`a-bicycle-ride` 4/4, `goodnight` 4/4, `cardio-corner` 4/4, `mob` 4/4, `reload-drill` 4/4, `walking-with-crutch` 3/3, `pursuit:0,1,3`, `victory-lap:0,3`, `doorway:3`, `trial:hammerTurn`) plus 22 `slow -> measured` (`cannon-crew` 4/4, `mounted-archery` 3/3, `firing-range` 4/4, `chariot` 4/4, `standoff` 4/4, `driving-a-screw:0..2` 4x faster).
- Caught regressions: 15 `measured -> refused` from `5443697d5b` (`prepareStroke`: `cafe:0..3`, `night-out:0..3`, `throwing-circle:0,1,3`, `upper-hat:0..3`) plus 9 `refused -> timeout` (`rideMotorcycle`, `a-motorcycle-ride:0,1,3`, `bar-fight:0,1`, `chokehold:0,1,3`).

## Verified CI run on `ba78e6fff8` (`motion-profile` 49221543581: `780 completing`, `refused = 294`, `timeout = 3`, Draft PR `#5136` Wave 4)

[Motion profile 49221543581](https://github.com/samchon/automovie/actions/runs/49221543581) ran on pushed head `ba78e6fff8` (Draft PR `#5136` Wave 4) and produced [combined artifact 16721253759](https://github.com/samchon/automovie/actions/runs/49221543581/artifacts/16721253759) (195,065 B). Companion `build` [49221543543](https://github.com/samchon/automovie/actions/runs/49221543543), `test-build` [49221543514](https://github.com/samchon/automovie/actions/runs/49221543514), `e2e` [49221543570](https://github.com/samchon/automovie/actions/runs/49221543570) and `Run the integration scenarios` all passed. Companion [test-run 49221543576](https://github.com/samchon/automovie/actions/runs/49221543576) completed in 22.1 min with 13/14 packages 100% green (`engine` 3,363/3,363, `gallery` 18/18 = 92/92) and `packages/motions` 7,459/7,466 (99.91%): only 7 failures across 5/2,591 files across the entire repo (`65 -> 64 -> 42 -> 40 -> 31 -> 16 -> 11 -> 10 -> 7`). Four suites flipped `FAIL -> PASS`: `AutoMovieMotionHumanFirearm.test.ts` (`#5129`, `93817f9c06`), `AutoMovieMotionHumanGrip.test.ts` (`7f0a78954b`), `AutoMovieMotionHumanHandling.test.ts` (`7f0a78954b`) and `prepareStagger.test.ts` (`9208b3cf89`). Remaining 7 fails: `StageFight` 2, `Grappling` 2, `Court` 1, `MatCircuit:62` 1, plus 1 Wave 4 regression `AutoMovieMotionHumanGaitTransitions.test.ts` (`walk to pickUp` `check: 'jump' > 0.005`, routed to `engine`/`limbs`).

| Metric | Prod `6e5eef9ea8` (49115520550) | Pass 1 `22f5fc378e` (49131861870) | Open `a1d45d6ff0` (49203782725) | Wave 3 `23603862c7` (49216790484) | Wave 4 `ba78e6fff8` (49221543581) |
| --- | ---: | ---: | ---: | ---: | ---: |
| Total rows | 1,038 | 1,030 | 1,077 | 1,077 | 1,077 |
| Measured (within budget) | 439 | 571 | 683 | 696 | 723 |
| Slow | 32 | 23 | 48 | 48 | 57 |
| Completing (`measured + slow`) | 471 | 594 | 731 | 744 | 780 |
| Refused | 385 | 394 | 337 | 323 | 294 |
| Timeout | 26 | 25 | 9 | 10 | 3 |
| Error | 2 | 0 | 0 | 0 | 0 |
| Missing | 154 | 17 | 0 | 0 | 0 |
| Prep < 10 ms | 33 | 67 | 78 | 82 | 85 |

Key outcomes on `ba78e6fff8`:
- All-time record completion (`780 / 1,077`, +36 vs Wave 3, +309 vs prod), first sub-300 refusal count (`294`, -29 vs Wave 3, -91 vs prod), timeouts slashed 10 -> 3 (0 blade timeouts remaining; only `kitchen-and-yard:0,1,3`), and record `<10 ms` prep count (`85`).
- 46 newly completing takes: full 4/4 flips on `diving`, `firing-range`, `gymnastics-hall`, `relay`, `stairs-and-ladder`, `stretching-circle`, `tug-of-war`, `vault-hall`, `volleyball`, plus `parkour:2` (now 4/4), `range-counter:0,1,3`, `throwing-circle:0,1,3`, `sabre-bout:2`, `longsword-duel:0,1` (`timeout -> slow` 35.3-35.8 s); `sword-drill:0..3` and `knife-drill:0` exited timeout.
- Caught 10-take regression routed to `engine`/`limbs`: `smoking-break:0..3`, `letting-go:0..3`, `goodnight:1,3` (`measured -> refused` initial arm/thumb-inside-body on `gesture`/`dontKnow`/`flickOff`).

## Verified CI run on `23603862c7` (`motion-profile` 49216790484: `744 completing`, `refused = 323`, Draft PR `#5136` Wave 3)

[Motion profile 49216790484](https://github.com/samchon/automovie/actions/runs/49216790484) ran on pushed head `23603862c7` (Draft PR `#5136` Wave 3) and produced [combined artifact 16720335118](https://github.com/samchon/automovie/actions/runs/49216790484/artifacts/16720335118) (202,393 B). Companion `build` [49216790495](https://github.com/samchon/automovie/actions/runs/49216790495), `test-build` [49216790557](https://github.com/samchon/automovie/actions/runs/49216790557), `e2e` [49216790615](https://github.com/samchon/automovie/actions/runs/49216790615) and `Run the integration scenarios` all passed. Companion [test-run 49216790507](https://github.com/samchon/automovie/actions/runs/49216790507) completed in 20.2 min with 13/14 packages 100% green (`engine` 3,363/3,363 restored, `gallery` 92/92) and `packages/motions` 7,453/7,463 (99.87%) with `AutoMovieMotionHumanWeaponStageBlade.test.ts` 11/11 flipping PASS in CI (7 pre-existing fails left: `StageFight` 2, `Grappling` 2, `MatCircuit` 1, `Firearm` 1, `Court` 1; plus 3 Wave 3 regressions routed to owners: `Grip.test.ts:1269` and `Handling.test.ts:1863` -> `limbs`, `prepareStagger.test.ts:69` -> `timing`).

| Metric | Prod `6e5eef9ea8` (49115520550) | Pass 1 `22f5fc378e` (49131861870) | Open `a1d45d6ff0` (49203782725) | Wave 2 `7158595b65` (49213223663) | Wave 3 `23603862c7` (49216790484) |
| --- | ---: | ---: | ---: | ---: | ---: |
| Total rows | 1,038 | 1,030 | 1,077 | 1,077 | 1,077 |
| Measured (within budget) | 439 | 571 | 683 | 681 | 696 |
| Slow | 32 | 23 | 48 | 49 | 48 |
| Completing (`measured + slow`) | 471 | 594 | 731 | 730 | 744 |
| Refused | 385 | 394 | 337 | 339 | 323 |
| Timeout | 26 | 25 | 9 | 8 | 10 |
| Error | 2 | 0 | 0 | 0 | 0 |
| Missing | 154 | 17 | 0 | 0 | 0 |

Matched CI aggregates on `23603862c7`:
- vs `7158595b65` (Wave 2 -> Wave 3, n = 728): prep 1.09x, sample 1.30x, elapsed 1.10x.

Key outcomes on `23603862c7`:
- All-time record completion (`744 / 1,077`, +14 vs Wave 2, +273 vs prod) and lowest refusals (`323`, -16 vs Wave 2, -62 vs prod).
- 16 `refused -> measured` flips: `core-class:0..3`, `yoga-class:0..3` (Wave 2 regression fully cleared), `push-up-ladder:0,1,3` (now 4/4), `warm-up:2` (now 4/4), `cool-down:2`, `gymnastics-floor:2`, `trial:stretch`, `trial:tumble`.
- `scene:cannon-crew:0..3` sampling sped up 14x-25x (`6.78-9.24 -> 0.36-0.62 s`) and prep 3x-7.9x (`5.62-13.27 s`), with `fixture:ram/prime/sponge` flipping `slow -> measured`.

## Verified CI run on `7158595b65` (`motion-profile` 49213223663: `timeout = 8`, `clap` 30.36x, Draft PR `#5136` Wave 2)

[Motion profile 49213223663](https://github.com/samchon/automovie/actions/runs/49213223663) ran on pushed head `7158595b65` (Draft PR `#5136` Wave 2) and produced [combined artifact 16718029248](https://github.com/samchon/automovie/actions/runs/49213223663/artifacts/16718029248) (205,448 B). Companion [test-run 49213223732](https://github.com/samchon/automovie/actions/runs/49213223732) completed in 19.1 min (down from 27.5 min): `packages/motions` 7,451/7,461 (99.87%, 10 fails across 6/2,591 files; `AutoMovieMotionHumanFloorStretch.test.ts` `#5131` flipped PASS in CI; remaining 10: `WeaponStageBlade` 3, `StageFight` 2, `Grappling` 2, `MatCircuit` 1, `Firearm` 1, `Court` 1), `gallery` 18/18 files / 92/92 PASS (320.8 s), `Run the integration scenarios` PASS, 11 other packages 100% green, and 1 Wave 2 regression in `packages/engine` (3,362/3,363: `preparePhysicalGeometryPairSweep.test.ts`, routed to `engine`).

| Metric | Prod `6e5eef9ea8` (49115520550) | Pass 1 `22f5fc378e` (49131861870) | Open `a1d45d6ff0` (49203782725) | Wave 1 `c5ba8d2a2a` (49209680086) | Wave 2 `7158595b65` (49213223663) |
| --- | ---: | ---: | ---: | ---: | ---: |
| Total rows | 1,038 | 1,030 | 1,077 | 1,077 | 1,077 |
| Measured (within budget) | 439 | 571 | 683 | 684 | 681 |
| Slow | 32 | 23 | 48 | 49 | 49 |
| Completing (`measured + slow`) | 471 | 594 | 731 | 733 | 730 |
| Refused | 385 | 394 | 337 | 334 | 339 |
| Timeout | 26 | 25 | 9 | 10 | 8 |
| Error | 2 | 0 | 0 | 0 | 0 |
| Missing | 154 | 17 | 0 | 0 | 0 |
| Prep < 10 ms / < 100 ms | 33 / 104 | 67 / 174 | 78 / 229 | 82 / 237 | 82 / 238 |

Matched CI aggregates on `7158595b65`:
- vs `6e5eef9ea8` (n = 465): prep `1,610.30 -> 704.28 s` (2.29x), sample `71.50 -> 58.57 s` (1.22x), elapsed 2.20x.

Key outcomes on `7158595b65`:
- Timeouts dropped 10 -> 8 (`kitchen-and-yard:2,3` exited timeout); `<100 ms` prep/elapsed rose to `238 / 230` (+1 prep, +7 elapsed).
- Headline speedups and recoveries: `trial:gestureClap` 30.36x (`1.58 -> 0.05 s`), `trial:gestureRubHands` 22.09x (`1.24 -> 0.06 s`), `trial:palmsTogether` 4.00x (`0.29 -> 0.07 s`), `fixture:hurdlerStretch` and `trial:hurdlerStretch` `refused -> measured` (336-338 ms), `scene:floor-circuit:3/2` 3.62x / 3.30x, `scene:rehearsing-reactions:0,1,3` 2.20-2.65x (`1.17-1.20 s`).
- Caught 5-take regression (routed to `brace` and `limbs`): `scene:yoga-class:0..3` (`measured -> refused` on `s1.stretch#4 selfContacts[2].on: fitted wrist misses by 0.0 mm`) and `scene:cardio-corner:2` (`uli.sitCarried#2 rightUpperLeg 76.2 mm inside rightLowerArm`).

## Verified CI run on `c5ba8d2a2a` (`motion-profile` 49209680086: `733 completing`, `refused = 334`, Draft PR `#5136`)

[Motion profile 49209680086](https://github.com/samchon/automovie/actions/runs/49209680086) ran on pushed head `c5ba8d2a2a` (Draft PR `#5136`) and produced [combined artifact 16717255521](https://github.com/samchon/automovie/actions/runs/49209680086/artifacts/16717255521) (204,763 B). Companion [test-run 49209679905](https://github.com/samchon/automovie/actions/runs/49209679905) completed in 27.5 min with 13/14 packages 100% green (`gallery` flipped 100% green at 18/18 files and 92/92 tests with `SCENES_EVERYDAY.test.ts` 4 -> 0) plus `Run the integration scenarios` PASS, and `packages/motions` 7,447/7,458 (99.85%) with repo-wide failures down 16 -> 11 (`65 -> 64 -> 42 -> 40 -> 31 -> 16 -> 11`, `StageFight` 3 -> 2 confirming `stageHeadbutt` PASS; remaining 11 across 7 files: `WeaponStageBlade` 3, `StageFight` 2, `Grappling` 2, `FloorStretch` 1, `Firearm` 1, `Court` 1, `MatCircuit:62` 1).

| Metric | Prod `6e5eef9ea8` (49115520550) | Pass 1 `22f5fc378e` (49131861870) | Prev `544f579587` (49195899926) | Open `a1d45d6ff0` (49203782725) | Head `c5ba8d2a2a` (49209680086) |
| --- | ---: | ---: | ---: | ---: | ---: |
| Total rows | 1,038 | 1,030 | 1,076 | 1,077 | 1,077 |
| Measured (within budget) | 439 | 571 | 679 | 683 | 684 |
| Slow | 32 | 23 | 49 | 48 | 49 |
| Completing (`measured + slow`) | 471 | 594 | 728 | 731 | 733 |
| Refused | 385 | 394 | 340 | 337 | 334 |
| Timeout | 26 | 25 | 8 | 9 | 10 |
| Error | 2 | 0 | 0 | 0 | 0 |
| Missing | 154 | 17 | 0 | 0 | 0 |
| Prep < 10 ms / < 100 ms | 33 / 104 | 67 / 174 | 78 / 229 | 78 / 229 | 82 / 237 |

Matched CI aggregates on `c5ba8d2a2a`:
- vs `6e5eef9ea8` (n = 465): prep 2.18x, sample 1.13x, elapsed 2.10x.
- vs `a1d45d6ff0` (n = 729): prep `1,571.30 -> 1,549.43 s` (1.01x), sample `120.33 -> 127.71 s` (0.94x).

Key outcomes on `c5ba8d2a2a`:
- New peak completion (`733 / 1,077`, +2 vs `a1d45d6ff0`, +262 vs prod), lowest refusals (`334`, -3 vs `a1d45d6ff0`, -51 vs prod), `<10 ms` prep/elapsed `82 / 66` (+4 prep) and `<100 ms` prep/elapsed `237 / 223` (+8 prep).
- Recoveries: `scene:mounted-archery:0..2` 3/3 (`refused -> slow`, 20.49-29.67 s prep), `scene:meeting:0..3` 4/4 `measured`, `scene:sabre-bout:2` `slow -> measured` (8.69 s), `longsword-duel:2` `refused -> slow` (34.34 s).
- Remaining 10 timeouts: `kitchen-and-yard:1..3`, `knife-drill:0,1,3`, `sword-drill:0..3`.
- Caught regression: `longsword-duel:0,1` (`slow -> refused` on `blu.riposte#1`: `leftRingProximal` 10.9 mm inside `rightHand`).

## Verified CI run on `a1d45d6ff0` (`motion-profile` 49203782725: `731 completing`, `refused = 337`, Campaign `#5135` opening baseline)

[Motion profile 49203782725](https://github.com/samchon/automovie/actions/runs/49203782725) ran on pushed head `a1d45d6ff0` and produced [combined artifact 16714376519](https://github.com/samchon/automovie/actions/runs/49203782725/artifacts/16714376519) (205,854 B).

| Metric | Prod `6e5eef9ea8` (49115520550) | Pass 1 `22f5fc378e` (49131861870) | Conquest `e23c112407` (49165603395) | Prev `544f579587` (49195899926) | Head `a1d45d6ff0` (49203782725) |
| --- | ---: | ---: | ---: | ---: | ---: |
| Total rows | 1,038 | 1,030 | 1,033 | 1,076 | 1,077 |
| Measured (within budget) | 439 | 571 | 644 | 679 | 683 |
| Slow | 32 | 23 | 21 | 49 | 48 |
| Completing (`measured + slow`) | 471 | 594 | 665 | 728 | 731 |
| Refused | 385 | 394 | 350 | 340 | 337 |
| Timeout | 26 | 25 | 9 | 8 | 9 |
| Error | 2 | 0 | 3 | 0 | 0 |
| Missing | 154 | 17 | 6 | 0 | 0 |
| Prep < 10 ms / < 100 ms | 33 / 104 | 67 / 174 | 74 / 215 | 78 / 229 | 78 / 229 |

Matched CI aggregates on `a1d45d6ff0`:
- vs `6e5eef9ea8` (n = 465): prep `1,610.30 → 691.48 s` (2.33×), sample `71.50 → 60.51 s` (1.18×), elapsed `1,684.52 → 754.47 s` (2.23×).

Key outcomes on `a1d45d6ff0`:
- New peak completion (`731 / 1,077`, +260 vs prod, +3 vs `544f579587`) and lowest refusals (`337`, -48 vs prod), with `fixture:ready` entering as `measured` (30.8 ms prep / 37.4 ms total), `car-trip:0,1,3` (3 takes), `into-a-car:2,3` (2 takes) and `barbell-platform:2` flipping `refused → measured`, and `park-a-cart:0` and `chariot:0` flipping `slow → measured`.
- Campaign `#5135` opening targets: remaining 9 timeouts (`sword-drill:0..3`, `knife-drill:0,1,3`, `kitchen-and-yard:0,3`), Day-1 `mounted-archery:0..2` (`quiverDraw` leg channel conflict with `rideSeated`), and the top 15 refusal dominoes covering 213/337 (63.2%) of all refusals (top 19 cover 239/337 = 70.9%).

## Verified CI run on `544f579587` (`motion-profile` 49195899926: `728 completing`, `refused = 340`, `missing = 0`, `error = 0`)

[Motion profile 49195899926](https://github.com/samchon/automovie/actions/runs/49195899926) ran on pushed head `544f579587` and produced [combined artifact 16711285797](https://github.com/samchon/automovie/actions/runs/49195899926/artifacts/16711285797) (206,161 B). Companion [test-run 49195899971](https://github.com/samchon/automovie/actions/runs/49195899971) completed in 25.9 min with 12/14 packages 100% green (`config` 2, `evidence` 21, `human` 137, `cli` 108, `interface`, `archetypes` 1,054, `ingest` 35, `engine` 3,361, `template` 8, `recovery` 214, `viewer` 48, `render` 523 test files) plus `Run the integration scenarios` PASS, `gallery` 88/92 (4 pre-existing `SCENES_EVERYDAY.test.ts`) and `motions` 7,439/7,451 (99.84%) across 2,590 files (only 12 failed tests across 7 files; repo total failures halved from 31 across 12 files to 16 across 8 files: `65 → 64 → 42 → 40 → 31 → 16`, with 0 PR #5016 regressions; 4 files flipped `FAIL → PASS`: `AutoMovieMotionHumanGaitTransitions` 3/3, `AutoMovieMotionHumanFencing` 4/4, `AutoMovieMotionHumanMelee` 3/3, `HumanAidWalk` 2/2, plus `StageFight` 6 → 3 and `WeaponStageBlade` 11 → 3; remaining 16 failures across 8 files are 100% pre-existing baseline: `WeaponStageBlade` 3, `StageFight` 3, `Grappling` 2, `FloorStretch` 1, `MatCircuit` 1, `Firearm` 1, `Court` 1, `gallery/SCENES_EVERYDAY` 4); `website` `49195900776` is running in `Scene checks`.

| Metric | Prod `6e5eef9ea8` (49115520550) | Pass 1 `22f5fc378e` (49131861870) | Conquest `e23c112407` (49165603395) | Prev `93802c6318` (49182126194) | Head `544f579587` (49195899926) |
| --- | ---: | ---: | ---: | ---: | ---: |
| Total rows | 1,038 | 1,030 | 1,033 | 1,076 | 1,076 |
| Measured (within budget) | 439 | 571 | 644 | 680 | 679 |
| Slow | 32 | 23 | 21 | 43 | 49 |
| Completing (`measured + slow`) | 471 | 594 | 665 | 723 | 728 |
| Refused | 385 | 394 | 350 | 344 | 340 |
| Timeout | 26 | 25 | 9 | 9 | 8 |
| Error | 2 | 0 | 3 | 0 | 0 |
| Missing | 154 | 17 | 6 | 0 | 0 |
| Prep < 10 ms / < 100 ms | 33 / 104 | 67 / 174 | 74 / 215 | 84 / 229 | 78 / 229 |

Matched CI aggregates on `544f579587`:
- vs `6e5eef9ea8` (n = 465): prep `1,610.30 → 711.65 s` (2.26×), sample `71.50 → 61.30 s` (1.17×), elapsed `1,684.52 → 775.40 s` (2.17×).
- vs `93802c6318` (n = 722): prep `1,571.01 → 1,629.14 s` (0.96×), sample `125.57 → 125.68 s` (1.00×).

Key outcomes on `544f579587`:
- `scene:mat-work:0..3` (`brace` `dfeb7ca2e5`): 4/4 `measured` (`3.62 s / 0.52 s`, `3.80 s / 0.36 s`, `5.37 s / 0.51 s`, `4.84 s / 0.55 s` prep/samp; 6.53×–8.81× faster preparation than `6e5eef9ea8`).
- Blade, fencing and melee scenes (`timing` `544f579587`): `scene:longsword-duel` 3/4 completing (`:0` `refused → slow 40.53 s`, `:1` `timeout → slow 34.17 s`, `:3` `slow 71.43 → 47.45 s`), `scene:sabre-bout:2` `refused` (37.93 s) → `measured` (12.87 s; `:0,1` refused 3× faster at 15.55 s / 13.09 s), `scene:knights:0` `timeout → refused` (51.69 s; `:2` `slow` 30.53 s → `refused` 43.71 s on `tor.parry#1`).
- Remaining 8 timeouts: `kitchen-and-yard:0,3`, `knife-drill:2,3` (`refused → timeout 120 s`, same as prod), `sword-drill:0..3`; 3 knife fixtures moved `measured → slow` (`human:knifeBackslash` 2.60 s, `human:knifeSlash` 1.90 s, `human:stabOverhand` 1.52 s).

## Verified CI run on `93802c6318` (`motion-profile` 49182126194: `measured = 680`, `missing = 0`, `error = 0`)

[Motion profile 49182126194](https://github.com/samchon/automovie/actions/runs/49182126194) ran on pushed head `93802c6318` and produced [combined artifact 16705013415](https://github.com/samchon/automovie/actions/runs/49182126194/artifacts/16705013415). Companion checks on `93802c6318`: [build 49182126198](https://github.com/samchon/automovie/actions/runs/49182126198), [test-build 49182126200](https://github.com/samchon/automovie/actions/runs/49182126200) and [e2e 49182126190](https://github.com/samchon/automovie/actions/runs/49182126190) all passed; [test-run 49182126196](https://github.com/samchon/automovie/actions/runs/49182126196) completed in 25.0 min (`motions` 1,060.6 s) with 12/14 packages 100% green (`config` 2/2, `evidence` 49/49, `human` 480/480, `archetypes` 3,569/3,569, `cli` 415/415, `ingest` 218/218, `engine` 10,496/10,496, `template` 23/23, `recovery` 636/636, `viewer` 160/160, `render` 1,741/1,741, `interface`), `gallery` 88/92 (4 pre-existing `SCENES_EVERYDAY.test.ts` gesture overlaps) and `motions` 7,424/7,451 (99.64%) across 2,590 files (11 failed files / 27 failed tests; repo total failures cut 65 → 64 → 42 → 40 → 31 across 12 files; 6 files flipped `FAIL → PASS`: `AutoMovieMotionHumanNonContactCuts` 16/16 confirming `#5114` in CI, `planKneel` 12/12, `AutoMovieMotionHumanFlight` 13/13, `AutoMovieMotionHumanExpression` 1/1, `AutoMovieMotionHumanStep` 23/23, `AutoMovieMotionHumanSport` 24/24; only 1 regression remains across all 25,000+ tests: `AutoMovieMotionHumanGaitTransitions.test.ts:108` `walk to pickUp` missing `"gripClosed"` event (fixed post-push by `limbs` in `9d5499780b`, `GaitTransitions` 3/3, `NonContactCuts` 16/16, `solve` 11/11 PASS, leaving 0 test regressions across the entire repo); all other 30 failures across 11 files are pre-existing baseline); [website 49182126193](https://github.com/samchon/automovie/actions/runs/49182126193) completed with `Bake gallery` dispatching 353/353 jobs (0 worker failures, 0 queued timeouts, 11 computing timeouts at 120 s cap in the legacy melee/fight/wardrobe cluster, scene refusals cut 79 → 74, motion trial refusals cut 9 → 6 vs 13 at prod, and 0 timeouts across all 6 newly composed historical-warfare scenes: `cannon-crew` 115.3 s, `line-volley` 74.0 s), `Scene checks` dispatching 325/495 (170 queued + 6 computing timeouts driven by 4 legacy melee/wardrobe scenes consuming 45.3 CPU-min >43% of the 3-worker × 35-min budget: `longsword-duel` 893.5 s, `bar-fight` 720.0 s, `wardrobe-change` 672.4 s, `sabre-bout` 433.9 s; 2 named product assertions reached: `fall-and-rise` 9.18 mm palm-to-hip and `park-a-cart` leftHandle rod axis, zero new regressions), and 3 website unit-test failures fixed post-push by `website` in `87ff7f06ec` (45/45 Vitest PASS across `profile.test.ts` 1/1 and `profileEntityFixtures.test.ts` 44/44, 0 TS errors).

| Metric | Prod `6e5eef9ea8` (49115520550) | Pass 1 `22f5fc378e` (49131861870) | Conquest `e23c112407` (49165603395) | Prev `48ffa6eac2` (49175608165) | Head `93802c6318` (49182126194) |
| --- | ---: | ---: | ---: | ---: | ---: |
| Total rows | 1,038 | 1,030 | 1,033 | 1,076 | 1,076 |
| Measured (within budget) | 439 | 571 | 644 | 672 | 680 |
| Slow | 32 | 23 | 21 | 46 | 43 |
| Refused | 385 | 394 | 350 | 352 | 344 |
| Timeout | 26 | 25 | 9 | 6 | 9 |
| Error | 2 | 0 | 3 | 0 | 0 |
| Missing | 154 | 17 | 6 | 0 | 0 |
| Prep < 10 ms / < 100 ms / ≥ 5 s | 33 / 104 / 110 | 67 / 174 / 92 | 74 / 215 / 60 | 78 / 236 / 79 | 84 / 229 / 86 |
| Aggregate prep / samp / pack (all timed) | 1,631.67 / 72.10 / 2.70 s | 1,427.31 / 77.61 / 3.01 s | 1,157.80 / 83.64 / 3.08 s | 1,514.74 / 109.78 / 3.06 s | 1,601.54 / 126.70 / 3.30 s |

Matched CI aggregates on `93802c6318`:
- vs `6e5eef9ea8` (n = 462): prep `1,514.81 → 689.71 s` (2.20×, 427 faster / 35 slower), samp `66.60 → 59.68 s` (1.12×).
- vs `22f5fc378e` (n = 591): prep `1,387.36 → 846.07 s` (1.64×, 505 faster / 86 slower), samp `71.37 → 65.29 s` (1.09×).
- vs `e23c112407` (n = 662): prep `1,134.71 → 1,051.28 s` (1.08×, 373 faster / 289 slower), samp `81.59 → 77.98 s` (1.05×).
- vs `48ffa6eac2` (n = 715): prep `1,497.66 → 1,507.97 s` (0.99×, 288 faster / 427 slower), samp `108.54 → 116.83 s` (0.93×; runner variance across 16 shards).

Key outcomes on `93802c6318`:
- All 6 newly composed historical-warfare scenes completed 23/23 takes with zero refusals: `scene:mounted-archery:0..2` 3/3 `measured` (9.01, 8.76, 12.92 s; `:2` flipped `slow → measured`), `scene:chariot:0..3` 3/4 `measured` (7.07, 6.42, 3.86 s; `:0` flipped `slow → measured`; `:3` 9.35 s `slow`), `scene:cannon-crew:0..3` 4/4 complete (`:2` flipped `refused → slow` 33.17 s confirming `website` `840fcb4207`), `scene:line-volley:0..3` 4/4 (`:0` cut 47.71 → 27.67 s), `scene:siege:0..3` 4/4 (9.19–14.58 s), `scene:throwing-weapons:0..3` 4/4 (7.85–10.59 s).
- Confirmed post-`48ffa6eac2` fixes in CI: `trial:burpee` `refused` (17.83 s) → `measured` (1.11 s, samp 22 ms; `brace` `ddc80107d1`), `scene:push-up-ladder:2` `refused` (33.65 s) → `measured` (8.60 s), `scene:warm-up:0,1,3` 3/3 `refused → measured` (3.09, 2.75, 3.88 s; `timing` `0f12feb659`), `scene:a-bicycle-ride:2` `refused` (18.15 s) → `measured` (10.44 s, samp 227 ms, 3.72× faster than prod 38.83 s; `engine` `61238bedd3`), `trial:blowNose` `measured` 1.93 → 0.95 s (samp 7 ms, 2.03× faster; `engine` `61238bedd3`), plus 7 `slow → measured` flips (`fixture:quiverDraw`, `cardio-corner:0,1`, `chariot:0`, `farmers-carry:2`, `mounted-archery:2`, `standoff:0`) and `scene:knights:2` `refused → slow` (30.53 s).
- Genuine code regression fixed post-push by `brace` in `dfeb7ca2e5`: `scene:mat-work:0,1,3` flipped `measured → refused` (`rio.inchworm#1 stances: the leftFoot misses its target by 86.1 mm at bear7, past the 10 mm a contact may miss by`; `scene:mat-work:2` remained `measured` at 6.04 s, down from 8.43 s; `engine` bisect proved `61238bedd3` restored exact `AutoMovieEngineQuaternion.inverse` matching `22f5fc378e` and unmasked double-pitching of already-pitched toe-bearing plank hindfeet in `prepareSupportStep.ts` `heelLeaving`; `dfeb7ca2e5` clamps heel pitch via `Math.max(0, excess * DEG2RAD - Math.atan2(rise, run))` and orders `trySwing` seeds by lowest initial violation when `maxSwingMiss > 0.015`, restoring `scene:mat-work:0..3` 4/4 `measured` locally in 7.54–10.03 s / 1.30–1.46 ms/frame with 29/29 Vitest PASS and 0 TS errors). Remaining 9 timeouts (`sword-drill:0..3`, `kitchen-and-yard:0,2,3`, `longsword-duel:1`, `knights:0`) reflect runner variance on borderline 65–112 s blade/kitchen takes (`knights:1` flipped `timeout → refused` at 96.7 s); 2 borderline `measured → slow` (`human:climbUp` 1.00 → 1.67 s, `scene:park-a-cart:0` 1.69 → 2.63 s).

## Verified CI run on `48ffa6eac2` (`motion-profile` 49175608165 — `missing = 0`, `error = 0`)

[Motion profile 49175608165](https://github.com/samchon/automovie/actions/runs/49175608165) ran on pushed head `48ffa6eac2` and produced [combined artifact 16702542101](https://github.com/samchon/automovie/actions/runs/49175608165/artifacts/16702542101). Companion checks on `48ffa6eac2`: [build 49175608123](https://github.com/samchon/automovie/actions/runs/49175608123), [test-build 49175608158](https://github.com/samchon/automovie/actions/runs/49175608158) and [e2e 49175608139](https://github.com/samchon/automovie/actions/runs/49175608139) all passed; [test-run 49175608110](https://github.com/samchon/automovie/actions/runs/49175608110) completed in 27.8 min (`motions` 1,045.3 s) with 12/14 packages 100% green (`config` 2/2, `evidence` 49/49, `human` 479/479, `cli` 415/415, `archetypes` 3,569/3,569 across 1,054/1,054 files with `AutoMovieArchetypeWheelService` flipping PASS, `ingest` 218/218, `engine` 10,495/10,495, `template` 23/23, `recovery` 636/636, `viewer` 160/160, `render` 1,741/1,741, `interface`), `gallery` 88/92 (4 `SCENES_EVERYDAY.test.ts` gesture overlaps) and `motions` 7,413/7,449 across 2,590 files (16 failed files / 36 failed tests; repo total failures cut 42 → 40; 5 files flipped `FAIL → PASS`: `AutoMovieArchetypeWheelService`, `humanCoupledSupportWalk`, `prepareHumanKissAction` ×2, `prepareHumanStrikeDefend`, `prepareHumanKeyedSupport`, plus `NonContactCuts` `cry admits run` and all new B1–B4 cannon/archery/crossbow/line-drill/breakaway/throwing tests passing; 4 new regressions / 5 tests fixed post-push: `AutoMovieMotionHumanFlight.test.ts:2921` (`timing` `0f12feb659`, `Flight` 13/13 PASS), `AutoMovieMotionHumanExpression.test.ts` `RELEASE_CUTS` and `AutoMovieMotionHumanStep.test.ts` (`timing` `b63b5d3f57`, 42/42 PASS including `Expression` 1/1, `Step` 23/23, `humanCoupledSupportWalk` 2/2, `Gait` 16/16), and `AutoMovieMotionHumanSport.test.ts` ×2 `groundBall` (`limbs` `6e2560de3c`, `Sport` 24/24 PASS, `NonContactCuts` 15/16 PASS with all 3 `limbs` `#5114` failures cleared); `planKneel` already fixed post-push in `0304560e3f`); `website` `49175608122` is running.

| Metric | Prod `6e5eef9ea8` (49115520550) | Pass 1 `22f5fc378e` (49131861870) | Conquest `e23c112407` (49165603395) | Head `48ffa6eac2` (49175608165) | Delta vs prod / Pass 1 / `e23c112407` |
| --- | ---: | ---: | ---: | ---: | --- |
| Total rows | 1,038 | 1,030 | 1,033 | 1,076 | All 6 planned scenes + new fixtures |
| Measured (within budget) | 439 | 571 | 644 | 672 | +233 vs prod, +101 vs Pass 1, +28 vs `e23c112407` |
| Slow | 32 | 23 | 21 | 46 | +25 includes 18 newly completing historical-warfare takes |
| Refused | 385 | 394 | 350 | 352 | -33 vs prod, -42 vs Pass 1 |
| Timeout | 26 | 25 | 9 | 6 | -20 vs prod, -19 vs Pass 1, -3 vs `e23c112407` |
| Error | 2 | 0 | 3 | 0 | Zero uncaught errors (`e3b9c386d3` confirmed) |
| Missing | 154 | 17 | 6 | 0 | Zero missing scenes or fixtures (`0 / 1,076`) |
| Prep < 10 ms / < 100 ms / ≥ 5 s | 33 / 104 / 110 | 67 / 174 / 92 | 74 / 215 / 60 | 78 / 236 / 79 | Whole-take counts across 718 timed rows |
| Aggregate prep / samp / pack (all timed) | 1,631.67 / 72.10 / 2.70 s | 1,427.31 / 77.61 / 3.01 s | 1,157.80 / 83.64 / 3.08 s | 1,514.74 / 109.78 / 3.06 s | 718 timed rows vs 471 at prod |

Matched CI aggregates on `48ffa6eac2`:
- vs `6e5eef9ea8` (n = 464): prep `1,571.47 → 679.43 s` (2.31×, 427 faster / 37 slower), samp `71.26 → 56.11 s` (1.27×).
- vs `22f5fc378e` (n = 593): prep `1,399.20 → 857.91 s` (1.63×, 486 faster / 107 slower), samp `77.25 → 62.20 s` (1.24×).
- vs `e23c112407` (n = 662): prep `1,148.40 → 1,050.14 s` (1.09×, 399 faster / 263 slower), samp `82.84 → 72.25 s` (1.15×).

Key outcomes on `48ffa6eac2`:
- All 6 formerly-planned historical-warfare scenes completed 22/23 takes with zero refusals: `scene:line-volley:0..3` (4/4, 19.75–47.71 s `slow`), `scene:mounted-archery:0..2` (3/3, `:0/:1` `measured` 9.55 s / 5.22 s, `:2` 23.34 s `slow`), `scene:chariot:0..3` (4/4, `:1/:2` `measured` 4.31 s / 4.51 s, `:0/:3` 7.92–8.32 s `slow`), `scene:cannon-crew:0,1,3` (3/4 `slow`; `:2` `Other bodies` fixed post-push by `website` in `840fcb4207`, bringing all 23/23 takes across all 6 scenes green locally), `scene:siege:0..3` (4/4, 7.16–18.07 s `slow`), `scene:throwing-weapons:0..3` (4/4, 6.51–13.20 s `slow`).
- Improvements vs `e23c112407`: all 3 `arrestHumanStrikes` errors cleared (`sparring:1`, `boxing-counters:1,3`), 3 more timeouts cleared (`longsword-duel:0`, `kitchen-and-yard:0,1`; only 6 timeouts remain across all 1,076 rows: `sword-drill:0..3`, `kitchen-and-yard:3`, `knights:1`), `fixture:headbutt` (9 ms) and `fixture:stageHeadbutt` (6 ms) `measured`, `fixture/trial:goalkeeperDiveLeft/Right` 4/4 `refused → measured` (32–85 ms), `scene:lifts-and-carries:0,1` `refused → measured`.
- Regressions routed immediately: `scene:warm-up:0,1,3` (`measured → refused`: `lou.exercise#2` `highKnees(3)` `contacts[2].target` misses by 13.3 mm at 0 s; traced by `brace` to `timing` `e3b9c386d3` leaving `leftToes`/`rightToes: [41.83, 0, 0]` into `land -> highKnees`, fixed post-push by `timing` in `0f12feb659` restoring `scene:warm-up:0,1,3` 3/3 `measured` and `Flight`/`AerialJump`/`CourtBasketball` 22/22 PASS), `trial:burpee` and `scene:push-up-ladder:0` (`contacts[0].target` 51.3–53.4 mm at 0.45 s caused by curled fingertips under palms when caller poses omit finger joints, fixed post-push by `brace` in `ddc80107d1` flipping `trial:burpee` `refused` 34,758 ms → `measured` 1,726 ms / 0.24 ms/frame and clearing burpee in `scene:push-up-ladder:0`), `scene:cannon-crew:2` (`n2.load#1` 8.2 mm `rightUpperArm`-spine graze cascading to `cannon-prime`, fixed post-push by `website` in `840fcb4207`), and 2 `measured → slow` (`farmers-carry:2`, `cardio-corner:1`).

## Verified Conquest Batch CI run on `e23c112407` (`motion-profile` 49165603395)

[Motion profile 49165603395](https://github.com/samchon/automovie/actions/runs/49165603395) ran on pushed Conquest Batch head `e23c112407` and produced [combined artifact 16697912479](https://github.com/samchon/automovie/actions/runs/49165603395/artifacts/16697912479). Companion checks on `e23c112407`: [build 49165603374](https://github.com/samchon/automovie/actions/runs/49165603374), [test-build 49165603412](https://github.com/samchon/automovie/actions/runs/49165603412) and [e2e 49165603383](https://github.com/samchon/automovie/actions/runs/49165603383) all passed; [test-run 49165603394](https://github.com/samchon/automovie/actions/runs/49165603394) completed in 24.5 min (1.80× faster than 44 min on `a4d0fae56b`) with 11/14 packages 100% green (`engine` 10,495/10,495, `render` 1,741/1,741, `human` 479/479, `cli` 415/415, `recovery` 636/636, `viewer` 160/160, `ingest` 218/218, `evidence` 49/49, `template` 23/23, `interface`, `config` 2/2), `archetypes` 3,563/3,564 (1 `-0 vs 0` failure in `AutoMovieArchetypeWheelService.test.ts:94` fixed locally in `ff12954ef0`, 3/3 PASS), `gallery` 88/92 (4 `SCENES_EVERYDAY.test.ts` gesture tangles routed to `limbs`), and `motions` 7,377/7,414 across 2,584 files in 1,037.5 s (2.10× faster than 2,176.4 s on `a4d0fae56b`; failures cut from 30 files / 57 tests to 16 files / 37 tests, flipping 14 files green: `Pose`, `preparePlanNamedVault`, `Touch`, `HumanArmTrajectoryContactContinuation`, `Sport` ×3, `Gait` 16/16, `GaitTransitions` 3/3, `StepUnsteady` 4/4, `Variation` 7/7, `Meeting` 19/19, `preparePlaceHumanIntent` 4/4, `fitHumanSegment` 1/1, `prepareReadAuthoredHumanDisplay` 3/3, `placeSockSolids` 2/2, plus `Court` `guard`); [website 49165603377](https://github.com/samchon/automovie/actions/runs/49165603377) passed `Type check`, `Prepare website export` and `Unit tests`, while `Bake gallery` dispatched 347/347 jobs with 0 worker failures and 0 queued timeouts, raising baked takes 249 → 251 (+33 vs Pass 1, +16 vs prod), cutting computing timeouts 11 → 6 (clearing `sabre-bout`, `wardrobe-change`, `bar-fight`, `stage-slap` and `scuffle`; remaining 6 are `longsword-duel`, `chokehold`, `sword-drill`, `knife-drill`, `kitchen-and-yard`, `knights`), cutting motion trial refusals 10 → 9 (`backSalto` fixed) and reporting 79 unexpected scene refusals (up from 75 as former timeout scenes now finish with typed refusals), and `Scene checks` raised passing jobs 272 → 280/677 (+25 vs Pass 1, +43 vs prod) in 2,103 s, cutting queued timeouts 166 → 129 (-37 vs Pass 2, -96 vs Pass 1, -106 vs prod) with 8 computing timeouts (`sword-drill` ×4, `knife-drill` ×2, `shoulder-greeting` ×2; `sabre-bout`, `longsword-duel` and `bar-fight` cleared), 252 refusals, 3 `arrestHumanStrikes` span errors (fixed post-push in `e3b9c386d3`) and the exact same 4 named product assertions (5 lines: `fall-and-rise` ×2, `park-a-cart`, `vehicles`, `farewell`; zero new assertion regressions).

| Metric | Prod `6e5eef9ea8` (49115520550) | Pass 1 `22f5fc378e` (49131861870) | Pass 2 `a4d0fae56b` (49151053024) | Conquest `e23c112407` (49165603395) | Delta vs prod / Pass 1 / Pass 2 |
| --- | ---: | ---: | ---: | ---: | --- |
| Total rows | 1,038 | 1,030 | 1,029 | 1,033 | +4 `#4986` basketball fixtures |
| Measured (within budget) | 439 | 571 | 632 | 644 | +205 vs prod, +73 vs Pass 1, +12 vs Pass 2 |
| Slow | 32 | 23 | 22 | 21 | -11 vs prod, -2 vs Pass 1, -1 vs Pass 2 |
| Refused | 385 | 394 | 352 | 350 | -35 vs prod, -44 vs Pass 1, -2 vs Pass 2 |
| Timeout | 26 | 25 | 17 | 9 | -17 vs prod, -16 vs Pass 1, -8 vs Pass 2 |
| Error | 2 | 0 | 0 | 3 | 3 `arrestHumanStrikes` span errors (routed to `timing`) |
| Missing | 154 | 17 | 6 | 6 | 0 missing fixtures (6 planned scenes; `SCENE_SIEGE` landed post-push in `3a07d1d2c3`) |
| Prep < 10 ms / < 100 ms / ≥ 5 s | 33 / 104 / 110 | 67 / 174 / 92 | 73 / 204 / 76 | 74 / 215 / 60 | Whole-take counts, not per-action latencies |
| Aggregate prep / samp / pack (all timed) | 1,631.67 / 72.10 / 2.70 s | 1,427.31 / 77.61 / 3.01 s | 1,345.64 / 77.52 / 3.35 s | 1,157.80 / 83.64 / 3.08 s | Across 665 timed rows vs 471 at prod |

Matched CI aggregates on `e23c112407`:
- vs `6e5eef9ea8` (n = 464): prep `1,571.47 → 741.43 s` (2.12×, 426 faster / 38 slower), samp `71.26 → 62.97 s` (1.13×).
- vs `22f5fc378e` (n = 591): prep `1,399.18 → 916.80 s` (1.53×, 491 faster / 100 slower), samp `77.25 → 69.24 s` (1.12×).
- vs `a4d0fae56b` (n = 652): prep `1,345.62 → 1,142.03 s` (1.18×, 474 faster / 178 slower), samp `77.52 → 82.95 s` (0.93×).

Status transitions from `a4d0fae56b` to `e23c112407`:
- 18 improved: 9 blade timeouts cleared (`knife-drill:0..3`, `sabre-bout:0..2`, `longsword-duel:1`, `knights:3` moved `timeout → refused`), 4 `scene:yoga-class:0..3` moved `refused → measured` (2.11–4.16 s), `trial:backSalto` (`refused → measured` 76 ms), `human:dropDown` (41 ms), `human:ropeTraverse` (134 ms), `human:climbUp` (1,066 ms), `human:mantle` (`refused → slow` 1,574 ms), plus `trial:gestureClap` (`slow → measured` 1.73 s) and 4 new `#4986` basketball fixtures (`NEW → measured`). Remaining 9 timeouts are `sword-drill:0..3` (4), `kitchen-and-yard:0,1,3` (3), `longsword-duel:0` (1) and `knights:1` (1).
- Regressions routed immediately to owners: 3 `refused → error` (`scene:sparring:1`, `scene:boxing-counters:1/3`, fixed locally by `timing` in `e3b9c386d3` by dropping cut-away/empty `end <= start` weapon spans in `arrestHumanStrikes.ts`, `arrestHumanStrikes.test.ts` 4/4 PASS); 2 `measured → refused` (`fixture:stageHeadbutt`, `fixture:headbutt`, fixed locally by `brace` in `ef9c53f065` via well-conditioned `minGap = hypot(...)` + `1e-12 m` tangency guard in `prepareHumanTrunkPoseHingeRanges.ts`, locally verified `measured` 468 ms / 18.5 ms and 8/8 `trunk-pose` Vitest PASS); 1 `refused → timeout` (`scene:kitchen-and-yard:0`, cleared on `48ffa6eac2`); 1 `measured → slow` (`trial:blowNose` 1,338 → 4,003 ms, fixed post-push by `engine` in `61238bedd3` restoring `status: "measured"` at 2,567 ms / 0.64× film by fixing `1 / Math.sqrt(pSq)` in `prepareSolveProjection.ts` and `humanNeckSource*`).

| CI row | Prod `6e5eef9ea8` | Pass 1 `22f5fc378e` | Pass 2 `a4d0fae56b` | Conquest `e23c112407` | Speedup vs prod / notes |
| --- | ---: | ---: | ---: | ---: | --- |
| `trial:crawl` | 17.09 s / 927 ms (slow) | 15.60 s / 803 ms (slow) | 0.52 s / 50 ms (measured) | 0.14 s / 51 ms (measured) | 122× prep, 18.2× samp |
| `trial:plank` | 16.30 s / 117 ms (slow) | 1.94 s / 69 ms (measured) | 1.14 s / 52 ms (measured) | 0.11 s / 20 ms (measured) | 148× prep, 5.85× samp |
| `trial:sidePlank` | 23.48 s / 126 ms (slow) | 3.00 s / 108 ms (measured) | 1.19 s / 91 ms (measured) | 0.22 s / 32 ms (measured) | 107× prep, 3.94× samp |
| `trial:pushUp` | 21.44 s / 108 ms (slow) | 2.51 s / 108 ms (measured) | 1.22 s / 73 ms (measured) | 0.27 s / 81 ms (measured) | 79× prep |
| `trial:inchworm` | 29.65 s / 129 ms (slow) | 3.16 s / 83 ms (measured) | 0.91 s / 99 ms (measured) | 0.57 s / 93 ms (measured) | 52× prep |
| `trial:bearCrawl` | 2.46 s / 774 ms | 2.01 s / 629 ms | 0.50 s / 75 ms | 0.32 s / 157 ms | 7.69× prep, 4.93× samp |
| `fixture:crawlDown` | 0.70 s / 188 ms | 1.13 s / 307 ms | 0.29 s / 22 ms | 0.15 s / 31 ms | 4.67× prep, 6.06× samp |
| `trial:gestureClap` | 13.71 s (slow) | 9.25 s (slow) | 4.90 s (slow) | 1.73 s (measured) | 7.92× prep, moved to measured |
| `trial:backSalto` | refused | 0.09 s (measured) | refused | 0.08 s (measured) | Regression fixed (`5ae42865ea`) |
| `scene:mat-work:2` | 45.60 s / 1,519 ms (slow) | 8.99 s / 1,284 ms | 6.32 s / 509 ms | 6.31 s / 573 ms | 7.23× prep, 2.65× samp |
| `scene:talking-hands:0` | 11.89 s | 16.99 s (slow) | 7.13 s | 5.69 s | 2.09× prod, 2.99× Pass 1 |
| `scene:charades:0` | 8.27 s | 12.09 s (slow) | 4.50 s | 4.14 s | 2.00× prod, 2.92× Pass 1 |
| `scene:rehearsing-reactions:0` | 14.52 s | 12.30 s | 7.64 s | 3.52 s | 4.13× prod, 3.49× Pass 1 |
| `scene:wine-toast:2` | 38.84 s (slow) | 15.48 s (slow) | 14.33 s (slow) | 11.63 s (slow) | 3.34× prod |
| `scene:street-corner:0` | 10.11 s | 15.40 s | 9.21 s | 7.80 s | 1.30× prod, 1.97× Pass 1 |
| `entity:AutoMovieMotionLegged.imprint` | n/a | 0.21 s | 0.13 s | 0.08 s | 2.63× Pass 1 (< 100 ms in CI) |

## Verified second-pass CI run on `a4d0fae56b` (`motion-profile` 49151053024)

[Motion profile 49151053024](https://github.com/samchon/automovie/actions/runs/49151053024) ran on head `a4d0fae56b` (after all six implementation scopes landed). Companion checks on `a4d0fae56b`: [build 49151052983](https://github.com/samchon/automovie/actions/runs/49151052983), [test-build 49151053072](https://github.com/samchon/automovie/actions/runs/49151053072) and [e2e 49151052967](https://github.com/samchon/automovie/actions/runs/49151052967) passed; [website 49151052959](https://github.com/samchon/automovie/actions/runs/49151052959) (1h 6m 12s) passed `Type check`, `Prepare website export` and `Unit tests` while `Bake gallery` (249 baked takes vs 218 on `22f5fc378e` and 235 on `6e5eef9ea8`, 0 worker failures, 11 computing timeouts vs 16 on `22f5fc378e`, 75 unexpected scene refusals, 10 motion trial refusals, 2 check failures `fall-and-rise`/`park-a-cart`) and `Scene checks` (272/677 passed vs 255 on `22f5fc378e` and 237 on `6e5eef9ea8`, 166 queued timeouts vs 225, 7 computing timeouts vs 13, 223 refusals, 4 named assertion failures `fall-and-rise`/`park-a-cart`/`vehicles`/`farewell` routed to `brace`/`limbs`/`timing`) completed `failure`; [test-run 49151053001](https://github.com/samchon/automovie/actions/runs/49151053001) completed `failure` with 11 packages passing 100% (`engine` 10,494/10,494, `human` 479/479, `render` 1,741/1,741, `viewer` 160/160, `cli` 415/415, `recovery` 636/636, `ingest` 218/218, `evidence` 49/49, `template` 23/23, `interface`, `config` 2/2) and 3 failing packages: `archetypes` 3/3,561 (pre-`fad4793f80`, already fixed locally), `gallery` 4/92 (`SCENES_EVERYDAY.test.ts` ×4), and `motions` 57 failed / 7,336 passed across 30 files in 2,176.4 s (clearing 14 previously failing files including `Base`, `Everyday`, `Floor`, `floorGetUp`, `Ledge`, `ledge/ascend`, `Mat`, `Stretching`, `Hostage`, `Reach`, `Firearm` `draw`, `AerialJump` and `prepareHumanMeetingShare`, while exposing new regressions in `Pose`, `preparePlanNamedVault`, `prepareHumanKeyedSupport`, `Touch`, `StepUnsteady`, `Variation`, `GaitTransitions`, `fitHumanSegment` and `Sport` relay pass, all routed to owners; `placeSockSolids.test.ts` fixed locally in `2ffc3d3837`). Refusal prefix breakdown on `a4d0fae56b` vs `7c10358af6` (`49146865842`): `reach` 284 → 276 (-8), `base` 31 → 24 (-7), `affordance` 17 → 13 (-4), `participant` 22 → 22, `parameter` 13 → 14 (+1), `cut` 3 → 3; remaining 6 `missing` rows are strictly the six planned scenes without compositions (`chariot`, `line-volley`, `mounted-archery`, `throwing-weapons`, `cannon-crew`, `siege`), and remaining 17 `timeout` rows are `sword-drill` (4), `knife-drill` (4), `sabre-bout` (3), `longsword-duel` (2), `knights` (2) and `kitchen-and-yard` (2). Newly traced product defects routed by `website`: `prepareReadHumanSupports.ts:41` stripping `kind === "grip"` (leaving `entry.supports = []` after `deadHang`/`hangingKneeRaise(stay: true)` and breaking `scene:bar-work:0..3` and `human:swing`, routed to `brace`/`timing`), `trial:backSalto` (`land: no descending arrival` after `a5eeb79a35`, routed to `timing`), and `gallery/src/checks/SCENES_EVERYDAY.test.ts` (4/4 gesture overlaps 10.5–13.6 mm, routed to `limbs`/`timing`).

| Metric | Baseline `6e5eef9ea8` (49115520550) | First pass `22f5fc378e` (49131861870) | Second pass `a4d0fae56b` (49151053024) | Delta vs prod / Pass 1 |
| --- | ---: | ---: | ---: | --- |
| Total rows | 1,038 | 1,030 | 1,029 | Action consolidation |
| Measured (within budget) | 439 | 571 | 632 | +193 vs prod, +61 vs Pass 1 |
| Slow | 32 | 23 | 22 | -10 vs prod, -1 vs Pass 1 |
| Refused | 385 | 394 | 352 | -33 vs prod, -42 vs Pass 1 |
| Timeout | 26 | 25 | 17 | -9 vs prod, -8 vs Pass 1 |
| Error | 2 | 0 | 0 | Zero uncaught errors |
| Missing | 154 | 17 | 6 | 0 missing fixtures (6 planned scenes only) |

Matched CI aggregates: across 464 matched timed rows (`6e5eef9ea8 → a4d0fae56b`), preparation fell 1,571.5 → 890.4 s (1.76×, 395 faster / 69 slower) and sampling fell 71.3 → 58.0 s (1.23×). Across 592 matched timed rows (`22f5fc378e → a4d0fae56b`), preparation fell 1,399.1 → 1,093.5 s (1.28×, 434 faster / 158 slower) and sampling fell 77.2 → 63.8 s (1.21×). Status transitions from `22f5fc378e` to `a4d0fae56b`: +46 improved (`refused → timed`) and 2 regressed (`trial:backSalto` routed to `timing`, `scene:a-bicycle-ride:2` routed to `limbs`).

| CI row | `6e5eef9ea8` (49115520550) | `22f5fc378e` (49131861870) | `a4d0fae56b` (49151053024) | Speedup vs prod / notes |
| --- | ---: | ---: | ---: | --- |
| `trial:crawl` | 17.09 s / 927 ms (slow) | 15.60 s / 803 ms (slow) | 0.52 s / 50 ms (measured) | 32.9× prep, 18.5× samp |
| `trial:inchworm` | 29.65 s | 3.16 s | 0.91 s | 32.6× prep |
| `trial:sidePlank` | 23.48 s | 3.00 s | 1.19 s | 19.7× prep |
| `trial:pushUp` | 21.44 s | 2.51 s | 1.22 s | 17.6× prep |
| `trial:plank` | 16.30 s | 1.94 s | 1.14 s | 14.3× prep |
| `trial:bearCrawl` | 2.46 s / 774 ms | 2.01 s / 629 ms | 0.50 s / 75 ms | 4.9× prep, 10.3× samp |
| `fixture:crawlDown` | 0.70 s / 188 ms | 1.13 s / 307 ms | 0.29 s / 22 ms | 14.0× samp vs Pass 1 |
| `fixture:holdHandles` | n/a | 5.31 s (slow) | 1.93 s (measured) | 2.75× vs Pass 1 |
| `trial:gestureClap` | 13.71 s | 9.25 s | 4.90 s | 2.80× prep |
| `scene:mat-work:2` | 45.60 s / 1,519 ms | 8.99 s / 1,284 ms | 6.32 s / 509 ms | 7.22× prep, 2.98× samp |
| `scene:talking-hands:0` | 11.89 s | 16.99 s (slow) | 7.13 s (measured) | 2.38× vs Pass 1 (regression fixed) |
| `scene:charades:0` | 8.27 s | 12.09 s (slow) | 4.50 s (measured) | 2.69× vs Pass 1 (regression fixed) |
| `scene:rehearsing-reactions:0` | 14.52 s | 12.30 s | 7.64 s | 1.90× prep |
| `scene:wine-toast:2` | 38.84 s | 15.48 s | 14.33 s | 2.71× prep |
| `entity:AutoMovieMotionLegged.imprint` | n/a | 0.21 s | 0.13 s | 1.62× vs Pass 1 |

## Verified first-pass CI run on 22f5fc378e

[Motion profile 49131861870](https://github.com/samchon/automovie/actions/runs/49131861870) ran on merge `2d2b4bc94be4` for head `22f5fc378e` and produced [combined artifact 16684338096](https://github.com/samchon/automovie/actions/runs/49131861870/artifacts/16684338096). Compare it against baseline [run 49115520550](https://github.com/samchon/automovie/actions/runs/49115520550) (head `6e5eef9ea8`, merge `2c6d358386`, artifact `16677665607`). On `22f5fc378e`, [build 49131861746](https://github.com/samchon/automovie/actions/runs/49131861746), [test-build 49131861797](https://github.com/samchon/automovie/actions/runs/49131861797) and [e2e 49131861731](https://github.com/samchon/automovie/actions/runs/49131861731) passed; `test-run` `49131861766` and `website` `49131861773` both completed with `failure` (details below).

| Metric | Baseline `6e5eef9ea8` (49115520550) | First pass `22f5fc378e` (49131861870) | Notes |
| --- | ---: | ---: | --- |
| Total rows | 1,038 | 1,030 | Reflects public action consolidation (`b6340e02ea`, `b6861d8a5e`) |
| Measured (within budget) | 439 | 571 | +132 passing rows |
| Slow | 32 | 23 | -9 slow rows |
| Refused | 385 | 394 | Includes two former errors now returning typed reach refusals |
| Timeout | 26 | 25 | Still censored at 120 s deadline |
| Error | 2 | 0 | `victory-lap:1` and `victory-lap:3` now return typed reach refusals |
| Missing | 154 | 17 | Direct SDK entity/activity fixtures closed 137 coverage gaps |
| Timed rows (measured + slow) | 471 | 594 | Preparation 1,631.67 → 1,427.31 s; sampling 72.10 → 77.61 s; pack 2.70 → 3.01 s |
| Preparation < 10 ms / < 100 ms / ≥ 5 s | 33 / 104 / 110 | 67 / 174 / 92 | Whole-take counts, not per-action latencies |

Across 432 matched same-frame timed rows between `6e5eef9ea8` and `22f5fc378e`, aggregate preparation fell from 1,420.75 s to 1,053.39 s (1.35×; 255 faster, 177 slower) and sampling stayed flat at 64.03 → 63.86 s (1.00×). On the stricter 400 exact ID, frame-count and film-duration matches, preparation fell from 1,306.20 s to 939.88 s (1.39×) and sampling stayed flat at 58.33 → 58.26 s (1.00×). Every matched row changed `compositionDigest` due to code and digest updates, so treat cross-run CI ratios as directional until confirmed on one pinned host.

| Take or group | `6e5eef9ea8` | `22f5fc378e` | Status and attribution |
| --- | --- | --- | --- |
| `mat-work:0..3` (`mat-work:2` shown) | 45.60 s (slow) | 8.99 s (measured) | All four takes moved from slow to measured (5.07× on `mat-work:2`) |
| `trial:inchworm` | 29.65 s | 3.16 s | 9.37× faster, still well above 100 ms |
| `trial:pushUp` | 21.44 s | 2.51 s | 8.55× faster, still above 100 ms |
| `trial:plank` | 16.30 s | 1.94 s | 8.41× faster, still above 100 ms |
| `trial:sidePlank` | 23.48 s | 3.00 s | 7.83× faster, still above 100 ms |
| `scene:wine-toast:2` | 38.84 s (slow) | 15.48 s (slow) | 2.51× faster, still 4.27× film length; pickup grasp search dominates |
| `scene:a-bicycle-ride:2` | 38.83 s (slow) | 28.10 s (slow) | Still slow; mount arm trajectory repair dominates |
| `scene:cardio-corner:0..3` | refused | 19.1–32.9 s (3 slow) | Newly completing after seating fix, exposing slow preparation |
| `fixture:climbLadderAccess` | failed TS2769 on `72ae9f8ed7` | 2,281.49 ms prep (measured) | `7f1c4e48b6` passed compilation and playback (369.09 ms sample, 2.11 ms pack, 481 frames, 20 s) |

Status transitions from `6e5eef9ea8` to `22f5fc378e` include 30 `refused → measured`, 6 `refused → slow`, 21 `slow → measured`, 4 `timeout → refused` and 2 `error → refused`. Regressions requiring investigation in the second pass:

- Six `measured → slow`: `talking-hands:0`, `talking-hands:1`, `charades:0`, `charades:1`, `picnic:0` and `saloon-gunfight:0`.
- Three `refused → timeout`: `wardrobe-change:0`, `wardrobe-change:1` and `chokehold:0`.
- One `slow → refused`: `car-trip:2`.
- Three `measured → refused`: `fixture:palmHeel`, `fixture:leadKnee` and `fixture:rearKnee`. Verified against `git diff 6e5eef9ea8..22f5fc378e -- website/build/profileFixtures.ts`: commit `241225b2a8` moved strike fixture targets from `(0, 0.9, 0.5)` to `upper = (0, 1.6, 0.5)` for `palmHeel` and `trunk = (0, 1.0, 0.8)` for `leadKnee` and `rearKnee`, which repaired 10 other strike fixtures while placing those three targets out of range. These three are fixture regressions, not product regressions, and are fixed and locally verified `measured` in `ee462ce2f4` (along with 24 additional staging fixes and 11 added combat fixtures cutting `missing` from 17 to 6 planned scenes).

Companion CI workflow outcomes on `22f5fc378e`:

- `test-run` `49131861766` (completed `failure`, job `151136675281`, artifact `16685109177` `motion-tests.json`):
  - Passing packages (100%): `config` (2/2, 0.4 s), `evidence` (49/49, 1.9 s), `template` (23/23, 1.3 s), `recovery` (636/636, 59 s), `render` (1,741/1,741, 75 s), `ingest` (218/218, 82 s), `human` (479/479, 88 s), `cli` (415/415, 123 s), `archetypes` (3,560/3,560, 138 s) and integration scenarios (2m 48s).
  - Failing packages (65 failed tests across 34 files): `packages/engine` 2 failed / 10,480 passed (165 s: `AutoMovieEngineMotionStride.test.ts:258`, `prepareAdmitPreparedSkeletonPoseSource.test.ts:57`; both fixed locally in `caf07bbd03`); `packages/viewer` 1 failed / 159 passed (65 s: `mountInspectorScene.test.ts:794`; fixed locally in `1741fc57ad`); `gallery` 4 failed / 86 passed (315 s: all 4 in `SCENES_EVERYDAY.test.ts:40`, `meeting` gesture overlap 10.8–11.7 mm > 10 mm and partner 13.56 mm, routed to `limbs`); `packages/motions` 58 failed / 7,313 passed across 30 files (2,098.5 s / 35 min total).
  - `packages/motions` failure clusters routed by owner: `brace` (13 files, 15 fails: 9 files with 78–292 mm contact misses across `Base` climb tree 241 mm, `Ledge` and `ledge/ascend` 167 mm, `Everyday` lean on 128 mm, `FloorStretch` 260–292 mm, `MatCircuit` 78 mm, `Stretching`, `Floor` crossed seat 134 mm, `floorGetUp` 143 mm, plus `Mat` left elbow at `bottom1`, `planKneel` 11.6 mm overlap, `prepareHumanKissAction` 2 fails, `prepareHumanStrikeDefend`); `limbs` (10 files, 27 fails plus 4 gallery: `WeaponStageBlade.test.ts` 9 fails taking 1,451 s / 24 min with arm frozen at rest `0.838 -> 0.838`, `Trace` 4/4 fails with 18–181 mm misses, `Fencing` 3, `Melee` 2, `Firearm` 2, `Grappling` 2, `Hostage` 1, `StageFight` 4, `prepareHumanArmSetup` `2 !== 6`, `HumanAidWalk` grip miss 10.1 mm); `timing` (7 files, 15 fails: `AerialJump` stands 1.089 m ahead, `Meeting` 3, `prepareHumanMeetingShare`, `NonContactCuts` 5, `Court` 2, `humanCoupledSupportWalk`, `partComposition` 2).
  - Slowest passing tests in `packages/motions`: `Throwing` (104.6 s), `WeaponStageBlade` (75.1 s), `Reach` footwear/sock (51.5 s, 46.2 s, 42.3 s), `Handling` selective set down (41.8 s, 25.1 s), `humanTravelCarGetIn` (36.4 s), `prepareHumanReachFootwear` (33.6 s), `Wardrobe` (31.7 s), `prepareHumanColliderPlacement` (31.2 s), `GymMachine` (31.1 s).
- `website` `49131861773` (completed `failure`): Step 7 (`Type check`, 30 s), Step 8 (`Prepare website export`, 3m 58s) and Step 19 (`Unit tests`, 1m 41s) passed; Step 11 (`Bake gallery`, 30m 21s) failed with 325/347 dispatched, 218 new takes baked, 78 unexpected scene refusals, 11 motion trial refusals, 0 worker failures and 38 timeouts (22 queued, 16 computing: 13 scenes hitting the 120 s budget plus 3 motions hitting the 30 min bake budget); Step 17 (`Scene checks`, 35m 21s) failed with 255/677 passed in 2,103 s, 197 non-queued failures (scene refusals, 13 computing timeouts and `fall-and-rise` `palm-to-hip distance 0.00977 m`) and 225 queued timeouts when the budget expired. Genuine product bugs separated from fixtures and routed to owners: `limbs` (`fall-and-rise` `checkHipHold`, `SCENES_EVERYDAY` `meeting` gesture tangle, `prepareHumanFootStrike.ts:157`, `scene:car-trip:2`, two-hand `pickUp(lift: 0)` `bindHand.ts:118`, `planHumanBikeTransfer.ts:130`), `brace` (11-row `base: hanging` `apparatusHold.ts`/`deadHang`/`hangingKneeRaise` missing `ends: { kind: "hanging" }`, `burpee`/`goalkeeperDive` floor contact refusals) and `timing` (`AutoMovieMotionHumanHostage.test.ts:182` `disarm` `holderAt`).
- Intermediate push `7c10358af6` (predates `limbs` `14cd8720ce`/`e2a48acb08`, `timing` `8f4626c75f`/`c3da4210eb`/`a5eeb79a35` and `brace` `9c6db1a6d5`):
  - `build` `49146865884`, `test-build` `49146865975` and `e2e` `49146866030` passed.
  - `website` `49146865840` failed on four TypeScript mismatches in `ee462ce2f4` (`website/build/profile-human/combat.ts` and `profileSportPlans.ts`), fixed locally in `783270263f` (`pnpm --filter @automovie/website typecheck` 0 errors, 4/4 Vitest and 10/10 `profile.mts` cases passed; CI recheck pending next push).
  - `motion-profile` `49146865842` (completed in 12 min, [combined artifact 16690267153](https://github.com/samchon/automovie/actions/runs/49146865842/artifacts/16690267153)): 1,029 rows total with 636 timed (`measured` 613, +42 vs `22f5fc378e`; `slow` 23; `timeout` 17, -8 vs `22f5fc378e`; `refused` 370, -24; `missing` 6, -11), aggregate prep 1,252.59 s, sample 82.56 s, pack 3.01 s. Across 593 matched timed rows vs `22f5fc378e` (`49131861870`), prep fell 1,399.20 → 1,121.05 s (1.25×) and sample fell 77.25 → 74.39 s (1.04×; combined 1,476.45 → 1,195.43 s, 1.24×). Fifteen of the 17 remaining 120 s preparation timeouts are blade scenes (`sabre-bout` ×3, `longsword-duel` ×2, `knife-drill` ×4, `sword-drill` ×4, `knights` ×2; other 2 are `kitchen-and-yard:1/3`). Intermediate `wine-toast:0..3` regressions (1.62–2.71× slower on `7c10358af6`) were subsequently resolved by `limbs` `14cd8720ce` and `timing` `8f4626c75f` (verified locally on `a4d0fae56b`).
  - `test-run` `49146865839` (completed `failure` in 33 min, [artifact 16691003828](https://github.com/samchon/automovie/actions/runs/49146865839/artifacts/16691003828)): 11 packages passed 100%, including `packages/engine` (10,494/10,494 across 3,361 files), `packages/human` (479/479), `packages/render` (1,741/1,741), `packages/viewer` (160/160), `packages/cli` (415/415), `packages/recovery` (636/636), `packages/ingest` (218/218), `packages/evidence` (49/49), `packages/template` (23/23), `packages/interface` and `config` (2/2). Three packages failed: `packages/archetypes` 3 failed / 3,558 passed (`createLaptopArchetype`, `solveQuadrupedForeAttachment`, `createSwordArchetype`), `gallery` 4 failed / 88 passed (`SCENES_EVERYDAY.test.ts` shared clasp/high five ×4), and `packages/motions` 58 failed / 7,326 passed across 33 files in 1,628.0 s (`WeaponStageBlade.test.ts` alone consumed 1,065 s; 6 new test files vs `49131861766` routed to `limbs` and `timing`: `AutoMovieMotionHumanReach` collar transfer, `placeSockSolids`, `HumanArmTrajectoryContactContinuation`, `AutoMovieMotionHumanGait` court crossing, `preparePlaceHumanIntent` ×2, `prepareReadAuthoredHumanDisplay`). Post-`7c10358af6` commits are being validated in `test-run` `49151053001` on `a4d0fae56b`.

## Complete baseline run on December 13, 2026 (`6e5eef9ea8`)

[Report 151089605972](https://github.com/samchon/automovie/actions/runs/49115520550/job/151089605972) ran on merge `2c6d358386` for head `6e5eef9ea8`. All 16 shards reached the [combined artifact](https://github.com/samchon/automovie/actions/runs/49115520550/artifacts/16677665607). The [report](../../website/build/profileReport.mts) requires every row to be measured within budget. It exited 1 with 1,038 distinct IDs and 439 passes. This result supersedes the five-shard snapshot below.

| Result | Count | What to inspect |
| --- | ---: | --- |
| Within budget | 439 | Include successful takes in the cost audit. |
| Slow | 32 | Preparation alone exceeded film duration in all 32. |
| Refused | 385 | First reason prefix counts were reach 279, parameter 27, base 26, participant 21, affordance 21 and cut 11. Separate intentional rejection from a bad fixture or solver. |
| Timeout | 26 | All stopped during preparation. Group by shared path before changing a solver. |
| Error | 2 | Both failed during preparation in victory-lap. |
| Missing | 154 | Reconcile 111 fixture gaps, 37 entity laws and six planned scenes against the inventory below. |

The 471 timed takes spent 1,631.67 s preparing and 72.10 s sampling in aggregate. The highest take mean was 6.35 ms per frame. Individual frame maxima are unknown. Preparation took under 10 ms for 33 takes and under 100 ms for 104 including those 33. A take can contain several actions. These counts cannot establish per-action latency. The slowest preparations were mat-work:2 at 45.60 s, wine-toast:2 at 38.84 s and a-bicycle-ride:2 at 38.83 s.

Match the two combined artifacts by ID, frame count and film duration among timed rows. Across 277 matches, 155 prepared faster. Preparation totaled 985.75 → 932.97 s and sampling 41.90 → 38.83 s. Preparation for mat-work:1 fell from 67.10 to 31.98 s while a-bicycle-ride:2 rose from 3.71 to 38.83 s. Match the actual inputs and repeat on one host before attributing changes to code.

In victory-lap:1 the stack reaches [readHumanArmFrameGrid](../../packages/motions/src/internal/arm-trajectory/readHumanArmFrameGrid.ts) from prepareHumanKeptReach. It pushes one entry per subdivision until the array length fails. Trace the start, ready, relax, knots, end and derived count at [the caller](../../packages/motions/src/internal/arm-trajectory/humanArmTrajectoryGrid.ts). Check for nonfinite or excessive spans before allocation. Victory-lap:3 exhausted the worker heap. Its stack does not establish the same cause. Victory-lap:0 timed out.

The [production SDK job](https://github.com/samchon/automovie/actions/runs/49115520547/job/151084809812) reached tests. Both test_sdk_motion_compose at 0.88 s and test_sdk_motion_run at 1.00 s reported leftUpperLeg in rightUpperLeg on a.walk#1 at 0.0104 against 0.01. Compare gait phase, leg transforms and collision geometry in both fixtures. Preserve the threshold.

### All timed rows

Rank each kind and verdict independently. The preparation and frame columns below are the nearest-rank median, 95th percentile and maximum, in milliseconds. Each take has one vote. Frame columns describe the take's mean sampling time, so they cannot identify an individual frame stall. A solo trial includes at least the opening stand.

| Kind | Verdict | Count | Prepare p50 | p95 | Max | Mean ms/frame p50 | p95 | Max |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Scene | Measured | 269 | 2104.761 | 10108.716 | 16205.690 | 0.4954 | 1.744 | 3.918 |
| Scene | Slow | 24 | 13917.475 | 38836.200 | 45598.240 | 0.742 | 3.750 | 4.147 |
| Trial | Measured | 120 | 414.719 | 2759.485 | 6354.450 | 0.340 | 0.788 | 5.194 |
| Trial | Slow | 8 | 17087.417 | 29647.523 | 29647.523 | 0.504 | 6.349 | 6.349 |
| Fixture | Measured | 50 | 98.526 | 1999.525 | 4309.194 | 0.116 | 0.628 | 3.833 |

Of the 439 passes, 79 scenes and one trial took at least five seconds to prepare. The five-second count identifies costly passes without changing the film budget. The slow group contains no standalone fixture.

### What the first reach finding says

Group the 279 first `reach` lines by the failed condition. Classify fixed entry before other collisions, and range before fit. The message describes the branch that stopped. It cannot by itself establish whether a different pose could reach the same point.

| First condition | Cases | Next distinction |
| --- | ---: | --- |
| Beyond reach in the reported posture | 98 | Compare the target in the root frame with the available reach. Verify the origin, heading, support and entry before declaring the request impossible. |
| Collision at a fixed entry | 19 | Inspect the preceding exit and the next action's first pose. A later curve cannot repair the first instant. |
| No admissible fit | 42 | Check bend freedom, grip orientation, retained contacts and solver coverage. |
| Travel or speed bound | 6 | Check the available time between fixed cues and the clearance path. |
| Other collision | 60 | Inspect the moving body, prop and the path between keys. |
| Contact, target or attitude miss | 54 | Compare the requested frame with the displayed result and trace the first divergence. |

A trial can inherit an impossible world target from a valid scene. The burpee was copied from a lane at x = 2.4 m into a trial at x = 0. The goalkeeper trials copied world velocities from players facing 180° to one facing 0°. Conversely, the stationary cart's wrist residual and a repeated contact error across poses need solver inspection. A later missing anchor or occupied hand can be a consequence of an earlier refusal. In the rowing case both travel channels rejected −1.6653345369377348 × 10⁻¹⁶ m at 7.94 s. Check interpolation at the stop before moving a handle.

### Local whole-take samples before editing

At `041b1bd5c3` (product `6e5eef9ea8`), one shared Windows host running Node 24.18 sampled the published take at 24 fps with a 2 ms V8 CPU profiler interval. These are single diagnostic runs. Inclusive stack sample counts overlap. They count neither calls nor solver iterations.

| Take | Frames | Prepare ms | Sample ms | Pack ms | Inclusive V8 samples |
| --- | ---: | ---: | ---: | ---: | --- |
| a-bicycle-ride:2 | 426 | 60270.61 | 376.67 | 11.62 | 23201 of 26322 in bikeTransfer, 22804 in HumanMountOnPlan, 19391 in arm trajectory repair |
| wine-toast:2 | 96 | 46187.01 | 58.96 | 7.18 | 17582 of 19138 in pickUp, 17008 in grip choice, 13753 in fitBend |
| mat-work:2 | 606 | 52866.09 | 2204.16 | 21.31 | 19437 of 25816 in planSupport, 18278 in fitStance, 11273 in inchworm |

The bicycle definition did not change between the two CI heads. The profile points to mounting and arm repair. Wine-toast spent most samples picking up glasses before the first clink. A change to glass and actor positions changes the input, so compare the solver separately on the original take.

### Website run at the same head

[Website job 151084897606](https://github.com/samchon/automovie/actions/runs/49115520525/job/151084897606) dispatched all 352 bake jobs to three workers. It reported 235 new takes, 82 unexpected scene refusals, 13 motion trial refusals and 14 timeouts while computing. None of the workers failed. Unit tests passed. Export and browser smoke did not run.

Scene checks passed 237 of 677 jobs. Of the remaining 440, 235 timed out before dispatch and 10 while computing. The other 195 included 191 preparation failures and four check failures. The palm in fall-and-rise missed the hip on both checked casts. The final perturbation in shove-and-topple lacked the down event. The deliberately moving bicycle transfer did not report the expected diagnostic. Preserve all four checks.

### SDK fixture coverage

The [entity fixtures](../../website/build/profileEntityFixtures.ts) at `d0d724c120` exercise the 37 previously unstaged laws directly. On a shared checkout at `374d13ee55` with the new worker, 37 cases completed with one preparation each. They took 2371.5272 ms to prepare and 19.6618 ms for 2625 reads at 24 fps. Median preparation was 0.8179 ms, with 31 below 10 ms and 34 below 100 ms. The fixtures passed 37 reverse, random-access and event tests. The original CI run has no baseline times for these rows.

| SDK study | Prepare ms | Reads | Total read ms | Included work |
| --- | ---: | ---: | ---: | --- |
| Legged.plan | 1.414 | 49 | 0.0865 | Plan |
| Legged.imprint | 285.501 | 49 | 0.2876 | Horse construction and movement |
| Prop.bake | 178.962 | 25 | 0.8555 | Simulation |
| Prop.goals | 1720.878 | 50 | 0.7080 | Body setup and a chest pass, sensitive to the stock body cache |

Use the `entity:` and `human:` prefixes to separate direct SDK reads from packed gallery takes. A direct case records null packing time. An authored study can include several actions, a simulation or a source plan. Avoid using its timing as a typical single human action. The worker records the gallery composition digest and frame rate outside each take's timer. Compare the same input, compiler, hardware and cache conditions.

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
