# CI red inventory

Owner: `tests-ci`. Each red check on master and on PR #5016, its cause, its fix or owning request, and its verification state. Update on every CI round.

## Triggers

PR #5016's head `ccfb9d6cc1` holds only the campaign's empty commit, so no path-filtered workflow ran on it. Every workflow but `release` and `format` filters `pull_request` by paths:

| Workflow | Runs on a PR that changes |
| --- | --- |
| `build`, `e2e` | `packages/*/src` (tests excluded), configs, lockfile |
| `test-build`, `test-run` | `packages/*/src`, `gallery/src`, `test/src`, configs, lockfile |
| `website` | `packages/**`, `gallery/**`, `website/**`, `config/**`, lockfile |

All except `release` also take `workflow_dispatch`, so a campaign head can be checked on demand with `gh workflow run <file> --ref campaign/performance`.

## Round 0: master `53e802b57e` / PR #5015 head `26f772bd06`

| Check | Run | Failure | Cause | Owner | State |
| --- | --- | --- | --- | --- | --- |
| `test-run` gallery | 48296022789 | `MotionInventory` binds `release`, `rest`, `athletics`, `wipe`, `useTool` to internals; `AutoMovieMotionHumanAerial.jump` unprefixed | The motions campaign gave those internals public templates (`6a7417a376`) and `AutoMovieMotionHumanJumping.jump` shares Aerial's member name; the gallery's hand list kept binding the internals over the public names | tests-ci | fixed in batch 1: hand entries removed, `thinking` and `sprintStart` bind the public `AutoMovieMotionHumanRest.rest` and `AutoMovieMotionHumanSport.athletics`, Aerial's jump is `aerialJump` in all four scene records |
| `test-run` gallery | 48296022789 | `SceneStatus` stale marks and 7 stale `MISSING_COMMANDS` | `stretch`, `exercise`, `racket`, `ballSport`, `pushPull`, `defend`, `clinch` shipped without their owners lifting the gallery entries | tests-ci | fixed in batch 1: entries removed; marks lifted on boxing-counters, morning-routine, boxing-class, stuck-sled; court-drills -> #4935, sparring -> #4940 |
| `test-run` motions | 48296022789 | 36 tests in 26 files | product defects in each test's path | motion-core, motion-combat, motion-everyday (dossier request) | open; tracked by the owners |
| `e2e` | 48296022474 | `test_sdk_motion_compose`: `a.stand#1` slip 0.0076 > 0.005 at 1.79 s, loose 0.0563 > 0.05 at 1.13 s | composed stand does not keep its planted foot | motion-core, #5018 | open |
| `website` bake | 48300550476 | 2 worker failures (`talking-hands` `Invalid array length`, `knights` throws a function value), 1 timeout (`shoulder-greeting`) | not isolated; #5017 | tests-ci (#5017) locates, product owner fixes | diagnostics in batch 1: internal errors carry their stack into the bake and scene reports |
| `website` bake | 48300550476 | 28 refused scenes whose reasons never printed | `bake.ts` printed refusal reasons only in `publish`, which a worker failure skips | tests-ci | fixed in batch 1: `reportRefusals` prints them on every run |
| `website` scene checks | 48300550476 | `Tourists reads tourists take 0, never played` | `tourists` is set aside (`refusedUntil: 4912`) while `checkTourists` still reads it; the guard counted a reading of a set-aside scene as a vacuous pass | tests-ci | fixed in batch 1: a reading of a marked scene waits with its scene and is counted in the report; a reading of an unplayed, unmarked take still fails; `sceneChecks.test.ts` resolves every reading against a composed scene's takes |
| `website` coverage | — | only the curated `PLAYED` list played every take (#5008) | `PLAYED` named families and scenes by hand and silently dropped ids that no longer resolve | tests-ci | batch 1: `PLAYED` is every composed scene not set aside; the scenes step gets `--budget 2100` in a 40-minute step, the job 120 minutes |
| `build`, `test-build` | — | green | — | — | — |

## Local verification

- Batch 1: one run of gallery `MotionInventory.test.ts`, `SceneStatus.test.ts`, `sceneChecks.test.ts` gave no result inside 10 minutes (Vitest's cold transform of the motions source on a machine running a capture batch). Per the user's CI-first order it was not retried; CI `test-run` verifies them.
- `website/build/*.ts` sits outside the shared type watch's program; `website` CI's `typecheck` step checks it.

## Shared-file commits

`git commit --only -- <path>` commits the path's whole working-tree content. Where another owner edits the same file by the routing's targeted-edit rule (`MISSING_COMMANDS.ts`, scene records), it also commits their unlanded hunks. 43551394e2 did that: it removed 16 combat entries from motion-combat's uncommitted work, and website run 48315467756 failed the type check on every scene naming them. f17a03d514 restored them.

tests-ci now commits a shared file through a temporary index outside the checkout: `read-tree HEAD`, the file's HEAD content plus only tests-ci's hunks as a blob, `write-tree`, `commit-tree -p <HEAD>`, then `update-ref HEAD <new> <old>` so a concurrent commit aborts the swap. Before any commit of a shared path, `git diff -- <path>` must show only tests-ci's hunks.

## Round 1 commits (pushed)

| Commit | What |
| --- | --- |
| 43551394e2 | MotionInventory binds public templates over internals; `aerialJump`; 7 shipped entries dropped; marks lifted or retargeted |
| f26b50e447 | bake prints every refusal reason; internal errors carry their stack |
| 01cda045cd | scenes plays every take of every composed unmarked scene; readings of marked scenes wait; `sceneChecks.test.ts` (Close #5008) |
| 5c0f3c46b6 | high knees and lunges through `exercise` kinds |
| f17a03d514 | restores the 16 combat entries 43551394e2 swept in |
| 5d8a0f2dc8 | push-up variants and `sidePlank` through `AutoMovieMotionHumanMat` (41e2a7a740); core-class lifted; push-up-ladder -> #4924 |

## Campaign head findings

- `build`, `test-build` red on c4c324048f: `packages/render/src/internal/draw-session/waitDrawFence.ts:25:22` TS10454 `no-invalid-void-type` (render-perf, dossier request). The shared type watch runs no lint plugin, so lint errors show only in CI.

### Round 2 (14:05Z, heads 5d8a0f2dc8..e9fa230e63)

| Check | Cause | Owner | State |
| --- | --- | --- | --- |
| `build`, `e2e`, `test-build` | lint TS10454 `waitDrawFence.ts:25` (c4c324048f) | render-perf | fixed in c061e3c2bf; `test-build` green on 199dbcba28 (48321956278) and 436463f55f (48323457456) |
| `build`, `e2e`, `test-build` | lint TS17113 `prepareEquineExpressionPose.ts:61` (c5ce96788f) | motion-visual | fixed in 199dbcba28; `test-build` green on 199dbcba28 and 436463f55f |
| `test-run` (48316729021, 5d8a0f2dc8) | only `packages/motions`: 38 failed, 6548 passed, 24 skipped; every other package green (gallery 22, evidence 49, cli 371, engine 10371, archetypes 3323, human 444, ingest 204) | each failing suite path owner (standing dossier request) | owners read `gh run view 48316729021 --log-failed` |
| `build` (48321956261, 199dbcba28) | green: both lint fixes confirmed | - | closed |
| `e2e` (48323457390, 436463f55f) | `test_sdk_motion_compose`: `a.stand#1` slip 0.0076 > 0.005 at 1.79 s and loose 0.0563 > 0.05 at 1.13 s (stand leftFoot) | motion-core (#5018) | open, owner tracks |
| `campaign-cli-startup` (48318372108, 02f7691708) | `Build head` failed on the same `waitDrawFence.ts` lint; the job itself never ran | render-perf (fixed in c061e3c2bf) | re-read on a head after 23:16 |
| `website` (48316728987, 5d8a0f2dc8) | type check green; `Bake gallery` failed; scene checks still running | tests-ci reads the log when the run ends | open |

## Campaign-only CI (remove before merging PR #5016)

| Where | What | Why |
| --- | --- | --- |
| `cancel-in-progress` of `build`, `e2e`, `test-build`, `test-run`, `website` | `&& github.head_ref != 'campaign/performance'` (lines tagged `# campaign-only`) | many workers push every few minutes; cancelled runs never finished, so no head was verified |
| `.github/workflows/campaign-capture.yml` | every case's verdicts on the default heap, the round's software-drawn batch (gallery, bodies, walk/run/crouch/seat/floor/kicks, rest-dog, rest-horse, seats); artifacts `capture-logs` (full stdout with each case's build, heap and draw cost) and `capture-media` | motion-visual's #4861 (no heap abort) and #4991 (each stairs flight reports) evidence; steps never fail the job, outcomes go to the summary |
| `.github/workflows/campaign-cli-startup.yml` | built CLI `--version`, `--help`, `create` x10 cold and warm at merge base and head (median, p90), then capture and render wall time and `progress.elapsedMilliseconds` in a production generated from head's packed packages; artifact `cli-startup` | scaffold-cli's #5019 and #4982 host side; the e2e template deletes its production, so the job generates its own the same way |
| `.github/workflows/website.yml` step `Unit tests` | **keep** (not campaign-only) | `test-run` leaves the website out, so its suites never ran in CI (#4883) |

Tracked for removal in #5033; every marker in the workflows names it. Requests for campaign CI jobs (benchmarks, capture verification) go to tests-ci in the dossier; each new job file is named `campaign-*.yml` and listed here.

## #4299 bake keys: finding (2026-12-09)

- `bakeCache.fingerprint()` already hashes the six SDK trees, the gallery, the lockfile and the loaded module closure of `TakeCompute`/`BakedTake`; a take key adds the scene rate and the whole composition.
- No `packages/motions/src` source uses a dynamic `import()`, and `TakeCompute` imports package roots that re-export every template. Every take therefore loads the same module closure, and an observed module trace is identical for all takes.
- Function-level V8 coverage is not sound either: every module's top-level (its data tables) runs for every take, so a data change would be attributed to all takes or none.
- Conclusion: under static imports the shared closure fingerprint is the smallest sound key. A per-take key needs law families loaded lazily behind a registration manifest (motion-core's architecture), after which the bake can key each take by the closure its worker actually loaded. Not started here; reported to the supervisor as blocked on that design.

## Reading CI on the campaign branch

GitHub keeps one pending run per concurrency group, so a newer push replaces the pending run of an older head; the in-progress run completes (campaign exception, #5033). Only heads that survive the current run's length are verified: read results on such a head, not on the newest push. A run per head was rejected: at this push rate about 50 website runs (100 min each) would queue in parallel.

Type watch: `type.watch.log` restarted 23:08:48 after memory exhaustion; a pass takes about 12 minutes. Before every commit, the latest completed pass must be clean in tests-ci paths. cc8845585a (website/build/bake.ts) was committed before that restart; confirm it on the first completed pass.

## #5017 causes located (local repro 23:09-23:15, first take of each scene, `PlaygroundPerformance.build` uncaught)

| Scene | Thrown at | Cause | Request |
| --- | --- | --- | --- |
| talking-hands | `packages/motions/src/internal/arm-trajectory/readHumanArmFrameGrid.ts:29` from the gesture stroke (`gesturePrepareStroke` -> `gesture-hands/planned` -> `humanArmPlannedPlanned.lay` -> `humanArmTrajectoryGrid`) | the piece loop pushes `ceil((end - start) / STEP)` instants with no bound, so a non-finite span instant fills the array | dossier, motion-core |
| knights | `packages/motions/src/internal/body-kinematics/prepareHumanPostureRawTranslated.ts:36` `structuredClone` | a posture from `stageBladeFootwork` carries a chooser function; `DataCloneError`'s message is the function source | dossier, motion-core and motion-combat |
| shoulder-greeting | read from CI | runs past the take budget. The local rerun was dropped (audit round 8: ttsx's runtime prebuild spawns tsc processes even with `--noCheck`, exhausting memory beside the watch pool); the bake now profiles a take that overruns its budget (`website/build/bakeTakeProfile.ts`), so the next website run prints its hot functions | file once the profile is read |

Local runner note: `ttsx` type-checks its project unless given `--noCheck`; local repros must pass `--noCheck` (the first attempt was stopped when it began checking).

## Interim commit policy (user order, until the fixed ttsc ships)

Commits stay local and are pushed in periodic batches; CI is the compile-error signal. Before each push: the affected Vitest cases green and the latest completed watch pass clean in tests-ci paths. When reading CI, a `cancelled` run superseded in its concurrency group is queue noise, not a red; only a completed `failure` on a surviving head counts. Every campaign-only marker keeps naming #5033.

## Hardcoding audit of tests-ci paths (2026-12-09, user order)

| Site | Finding | Action |
| --- | --- | --- |
| `website/build/qualifyMotionTakes.ts` | `if (id === "low-table-scramble") checkScramble(built)`: a per-id assertion only that script ran | moved to the named check `gallery/src/checks/checkLowTableScramble.ts` (65b9868360, local) |
| `gallery/src/checks/checkVehicleScenes.ts` | generic reader branched on `car-trip` (door at a literal 4.6 s) and `a-bicycle-ride` | joint keys read from the composition for every vehicle; bicycle is its own reader (d7b8d991d5, local) |
| `gallery/src/motions/package/MotionInventory.ts` | 81 import lines bind `packages/motions/src/internal/**` by relative path: social and coupled acts, gesture emblems, strike presets, apparel, floor, aid and transfer acts | the gallery shows calls a production cannot make (#4882); each needs a public template from its owner, then the binding moves to the public name. Dossier request filed |
| `gallery/src/checks/check{VehicleScenes,Tourists,FarewellScene,EverydayScenes}.ts` | read motions internals (`collider-audit` tangle and partner contact, `HUMAN_FOOT_BEARING`, seated `point`) by relative path | needs public audit readers from motion-core; dossier request filed |
| `website/build/catalogue/checkArchetypeAliases.ts` | identity check special-cased `createScenicContainer`/`cargoPod` | every alias held to legacy geometry and every legacy affordance (645bcf0efe, local) |
| `gallery/src/motions/package/MotionInventory.ts` `missingAction` | bespoke sentence for `aidWalk` | every missing command names its `MISSING_COMMANDS` issue (2ced99e076, local, temp index past motion-everyday's `sway` hunk) |
| `gallery/src/playground/data/playgroundActionParams.ts` | rewrites `stand` `seconds` to `hold` at play time (legacy saved compositions; `checkPlaygroundCues` and `checkPlaygroundScheduleCuts` pin it) and injects the cast `sex` only for `athletics`/`sprintStart` | stand migration moved to `PlaygroundAddress` (tests-ci, 2026-12-10); sex injection filed to motion-combat (dossier 2026-12-10), deleted when the sprint start reads the body: the legacy rewrite belongs in a versioned address migration, and the `sex` binding in the template binding (a binding that declares the cast parameters it reads) instead of a name list |
| `website/build/smoke.ts` `COUNTERS` | wraps `HTMLCanvasElement.prototype.getContext` in the page to count WebGL contexts | kept: an init-script probe in the test browser, not product code; no browser API reports a page's context count |
| `website/src/app/(docs)/gallery/page.tsx` | features `high-jump` by id with `filter`, so a renamed scene vanishes silently | lookup throws when the scene is gone (local commit) |
| `.github/workflows/evidence.txt` | the evidence workflow is switched off by renaming it to `.txt` ("Disabled for a while", since #4331/#4651 on master) | not changed: re-enabling evidence CI is a scope decision for the user; the standard switch-off is `gh workflow disable` or a `workflow_dispatch`-only trigger. Reported |

## Shared-checkout push protocol (campaign-wide, from motion-core)

Any push carries every worker's local commits, so the commit is each worker's last verification gate. A red on a pushed head is attributed to the whole commit set at that head (`git log <previous green head>..<red head>`), not only the pusher's commits.

## Round 3 (2026-12-10 00:00 KST)

| Item | Finding | State |
| --- | --- | --- |
| "ghost" test-run 48323777671 (84082353d4) | not stale: ran 14:27Z-14:53Z, concluded `failure`; only `packages/motions` red, 50 failed / 6552 passed / 19 skipped (35 files), up from 38 on 5d8a0f2dc8; every other package green | motions path owners (standing request); attribute to the commit set `5d8a0f2dc8..84082353d4` |
| measurement on demand | head 1fd9aa1e45 settled (no push since 23:48 KST) and has test-run 48328584483 in progress; no dispatch needed | read when it completes |
| 1fd9aa1e45 (#5037, 11 interface types removed) | `git grep` over HEAD and the working tree finds no reference to any removed name; compile confirmation is `test-build`/`build` on 1fd9aa1e45 | pending CI |
| gallery `sceneChecks.test.ts` (targeted, local) | 1 passed in 912 s (transform 86%); covers 65b9868360 and d7b8d991d5 | green |

## Round 4 (2026-12-10, website run 48333264137 on bf0af0b92f)

| Red | Cause | Owner | State |
| --- | --- | --- | --- |
| Prepare website export | `ArchetypeFamilyExports.generated.ts` stale after the bird, snake, fish, insect, flower, grass, shrub, aircraft and helicopter archetypes | tests-ci | regenerated in 9717525036 (pushed); `ArchetypeRegistry.test.ts` green. Archetype authors run `node website/build/generateArchetypeFamilyExports.mjs` in the commit that adds a family. |
| Scene checks: no take profile | the scene checks play takes in `website/build/scenes.ts`, which lacked the `bakeTakeProfile` watchdog of `bake.ts` | tests-ci | 41cec07b9c wires it; talking-hands' profile prints on the next website run |
| Scene checks: 144 of 374 jobs | grouped by cause in the dossier's Cross-owner requests (2026-12-10 entry) | motion-core, motion-everyday, motion-combat | filed; the seven hips-proxy starts and fall-and-rise's hip hold are named by 601675d3c9, to confirm on 48342678387 |

A `refusedUntil` mark cannot set aside a take that a bound command refuses (stuck-sled's in-place `pushPull`, #4896): `SceneStatus.flaws` admits a mark only over an unbound act. Such a scene stays red until its owner lands the command (#4944); tests-ci does not mark it.
- #5037 compile confirmation: test-build 48337650213 passed on 107b09f863, which contains 1fd9aa1e45; the 11-type deletion leaves no dangling reference in the compiled tests. A build run on a head containing it has not yet completed uncancelled.
- campaign-cli-startup 48335047627 (b1e417c0d2) failed at "Build head" on the archetypes compile error (`addChainHinges.ts:40`, `createFish.ts:9`, `createSnake.ts:9`) that 107b09f863 fixed; the workflow itself ran as designed.
- #4994 skip census (2026-12-10 01:03, working tree): 20 `Skipped until #4994` sites in 11 files. Gone since the first census: `restGoal.test.ts` (601675d3c9) and `prepareHumanKnitStitch.test.ts`. New, each naming its motion-core cause: `AutoMovieMotionHumanMelee.test.ts` (2, `Weapon.stageBlade` wrist), `AutoMovieMotionHumanStageFight.test.ts` (2, arm planner path). Remaining owners as routed in the dossier: motion-core (Phases, wipe, Firearm via `Reach.arm`, Fencing/Melee/StageFight/StrikeKick causes), motion-combat (WeaponStageBlade), motion-everyday (Mat 5, humanCoupledSupportWalk), render-perf (mountInspectorScene).

## Round 5 (2026-12-10 01:16 KST, head 5258aa6bcc)

Handoff verification (distrust pass over the inherited state; every claim checked against the repository or GitHub):

- The four audit commits exist with their `Refs` lines: 65b9868360 and d7b8d991d5 `Refs #5009`, 645bcf0efe `Refs #5009`, 9e5420d702 `Refs #5008`; 2ced99e076 names `Refs #4882`.
- 41cec07b9c wires `bakeTakeProfile.open()` into each scene-check child of `website/build/scenes.ts` and passes the pool's `takeTimeout` to the child as `argv[4]`; content matches its message. It is pushed: the PR head (now 820f659787) contains it.
- Ghost run 48323777671 confirmed: head 84082353d4, created 14:26:05Z, concluded `failure` at 14:53:23Z; the Round 3 record is accurate.
- Mark corrections confirmed: court-drills carries `refusedUntil: 4935` (SCENES_SPORT.ts:254). Sparring carries no mark: 43551394e2 retargeted it #4908 -> #4940, then b576fa3c61 shipped the reaction rows including `pushed` and lifted the mark in the same commit, as the routing rule requires. End state correct.
- test-run 48328584483 on 1fd9aa1e45 confirmed: motions 49 failed / 6556 passed / 19 skipped in 35 files; the failed-file list holds only `packages/motions` paths.
- #4994 census re-counted 01:12: still 20 `Skipped until #4994` sites in 11 files, same distribution as the 01:03 census (Mat 5, StageFight 2, StrikeKick 1, Firearm 1, Melee 2, Fencing 3, mountInspectorScene 1, wipe 1, humanCoupledSupportWalk 1, WeaponStageBlade 2, Phases 1).

New red attribution (resolved):

- `test-build` 48341818032 (completed failure on 601675d3c9): TS2300 duplicate identifier `AutoMovieMotionFlock` in `packages/motions/src/executable/internal/entityArchetypePairing.test.ts:21-22`, introduced by 91e617f920 (motion-visual's bee swarm) into motion-core's harness test; confirmed again on 74670dcd0a (48342678343, the only error) and on 5258aa6bcc (48346127711). Fixed by cce4977593 (drop the duplicate import, vitest 7/7 green before commit per motion-core's close-out), in ancestry since 510533188f: test-build 48347258169 on 820f659787 completed success. The dossier request is closed.

CI state at 01:35, head 883fafd2a9:

- Five commits landed after 820f659787 (40d4a2b7fa, 53be09d1be, 43d7fd2d42, f1aad31e82, 883fafd2a9 — archetypes/ingest/docs, all other owners) and were pushed at 16:34:00Z; their batch is pending/in progress (test-build 48350648717 started). The 820f659787 batch is cancelling; its test-build completed success first (flock fix confirmed).
- The first valid reading of the hips-proxy starts and the talking-hands take profile is now the website run of the 883fafd2a9 batch (48350648771); the 820f659787 website run (48347258305) may still finish its scene checks before cancellation — read whichever completes.
- campaign-capture 48347133452 in progress on 510533188f: the fixed workflow runs; at 01:30 it was in "Draw the walking, crouch, seat, floor and kick cases" (second draw step). Draws first, verdicts after — artifacts should upload even where a step times out.
- Still completing on older heads (campaign exception): build/e2e on 74670dcd0a — valid for the current head in their filtered paths, since the commits between touch only `website/build/scenes.ts`, `.agents` docs, archetypes/ingest source (outside build/e2e filtered paths — recheck) and `.github/workflows/campaign-capture.yml`. test-build on 74670dcd0a completed failure (the flock duplicate). test-run 48337650667 on 107b09f863 and website 48339446956 on e206370044 predate the profiling wiring; the website run's "Prepare website export" failed on the stale generated file that 9717525036 later fixed, but its scene checks run on.
- Round 4's "confirm on 48342678387" is void: that website run (74670dcd0a batch) was replaced in its pending slot by 48346127616; read the hips-proxy starts there instead.
- campaign-capture starvation fixed in 510533188f (pushed 01:17): run 48324218073 (b66d65e671) had sat in its single all-case verdicts step since 14:28Z; with `cancel-in-progress: false` it blocked the group, and a job timeout would have cancelled the upload steps behind their `!cancelled()` guards. The draws now run first, the verdicts run in two halves of the case list, and every step carries `timeout-minutes` (job 360), so a timed-out step fails without cancelling the job and the uploads keep whatever the tee'd logs hold. The stuck run was cancelled at 01:18; its verdicts measured a head more than 20 commits stale. The next capture run starts on a head holding the fixed workflow. 820f659787 (pushed 01:18) then added `exercise,dance,mat` to the batch step (motion-visual's dossier request; HEAD registers all three families). Both requests answered in the dossier.

Pending tests-ci commit: the predecessor's uncommitted stand migration — `PlaygroundAddress.savedParams` converts a saved stand's `seconds` to `hold` at decode/encode (overlays included), the play-time rewrite in `playgroundActionParams.ts` is dropped (the `sex` injection stays until motion-combat's sprint-start fix), `checkPlaygroundCues` authors `hold` directly and `checkPlaygroundScheduleCuts` pins the migration over versions 1-3. Read-verified: the fixture saves `{ seconds: 2, marker: "preserved" }` and asserts `{ marker: "preserved", hold: 2 }`; the omit-by-rest pattern already passed lint in its old place. Gate before commit: one green run of `sceneChecks.test.ts` (the only covering suite) once a watch pass is down and a machine slot is free, plus that pass clean in these paths (it started 01:17:15, after the edits).

#4883 audit, tests-ci paths (01:15-01:20): no vacuous passes found. `website/src/**/*.test.ts` (12 suites) read in full: every suite asserts exact values or discrimination (digest collision pairs, eviction orders, abort semantics), and the collection-wide cases carry non-empty guards (`names.length !== 0`, `encoded > 0`). `packages/evidence/src/**/*.test.ts` (21 suites) scanned: assertions are `deepEqual`/`throws` with message regexes; every loop iterates an inline literal, and the two bare `assert.ok(Array.isArray(...))` sites in `createDevelopmentContractClaims.test.ts` are followed by deep equality on the array's contents. `packages/interface/src/analysis` holds contracts only, no suites. `test/src/{website,gallery}` do not exist. The motions-family suites are audited by their owners through the #5009 step 3 rewrite request. #4882 re-check: still 81 internal bindings in `MotionInventory.ts` and the same four check files reading internals; nothing landed to drop.
