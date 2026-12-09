# CI red inventory

Owner: `tests-ci`. Each red check on PR #5016, its cause, its owner and its verification state. Rewrite the current round on every CI round; delete a row once a green run on a surviving head confirms it.

## Triggers

Every workflow but `release` and `format` filters `pull_request` by paths, and a campaign push touches all of them:

| Workflow | Runs on a PR that changes |
| --- | --- |
| `build`, `e2e` | `packages/*/src` (tests excluded), configs, lockfile |
| `test-build`, `test-run` | `packages/*/src`, `gallery/src`, `test/src`, configs, lockfile |
| `website` | `packages/**`, `gallery/**`, `website/**`, `config/**`, lockfile |

All except `release` also take `workflow_dispatch` (`gh workflow run <file> --ref campaign/performance`).

## Reading CI on the campaign branch

GitHub keeps one pending run per concurrency group, so a newer push replaces the pending run of an older head; the in-progress run completes (campaign exception, #5033). A `cancelled` run is queue noise. Only a completed `failure` on a head counts, and it is attributed to the commit set since the previous green head of that workflow (`git log <green>..<red>`), not to the pusher alone.

## Round 6 (2026-12-10 03:05 KST, heads e7f057f7e9..407ec04227)

| Check | Run (head) | Failure | Cause | Owner | State |
| --- | --- | --- | --- | --- | --- |
| `build`, `test-build`, `e2e`, `campaign-cli-startup` build step | 48357533311, 48357533429, 48357533510, 48357533648 (d11c6a7bab) | TS12028 `evidence/singular` at `packages/archetypes/src/internal/road-vehicle-geometry/CAR_WHEEL_SUSPENSIONS.ts:24` | 43d7fd2d42 declared `CAR_WHEEL_SUSPENSION` beside `CAR_WHEEL_SUSPENSIONS` | motion-visual | fixed in d32d4c1691: `test-build` 48362972488, 48366161810 (6932b542f1) and 48367614864 (407ec04227) green; `build` and `e2e` pending on 006b88142e |
| `campaign-cli-startup` timing | 48321956226 (199dbcba28) | base `--version`: `ERR_UNSUPPORTED_DIR_IMPORT ... packages/template/src/scaffold` | a workspace package resolves through its source `main`; `publishConfig` applies only on pack | tests-ci | fixed in 407ec04227: each side packs the CLI's workspace closure, installs it in an empty project and times that `lib/bin.js`; capture runs with `AUTOMOVIE_CAPTURE_TIMING=1`, stderr kept as `capture-timing.log`. Verify on the first completed run on a head containing it |
| `website` bake | 48357533464 (d11c6a7bab) | 144 new takes, 32 unexpected scene refusals, 8 motion trial refusals, 1 worker failure, 3 timeouts | product refusals; see [Website bake](#website-bake-48357533464) | motion-core, motion-combat, motion-everyday | open |
| `website` scene checks | 48357533464 | 230 of 374 jobs passed in 1627 s | same takes as the bake | same | open; the one unsharded job judged all 374 within its 2100 s budget (#5008's structure, 01cda045cd), so #5008 is verified once this job passes |
| `test-run` | 48353118776 (f461907fdd) | motions 33 failed in 23 files; engine 1 (`AutoMovieEnginePopulationRuntime.test.ts` prototype variation); archetypes 1 (`createBowArchetype.test.ts` limbs with the drawn string, after f1aad31e82); render 1 (`AutoMovieRenderCapture.test.ts` plan request keys); viewer 9 in 3 files (`reduceInspectorState`, `formatInspectorAddress`, `createInspectorAddressWriter`) | each failing suite's own code | motions path owners; engine motion-core; archetypes motion-visual; render and viewer render-perf | open; config, evidence, cli, human, ingest, template, recovery and gallery green |
| `test-run` | 48362972654 (d32d4c1691) | motions 21 files; archetypes and engine as above; render and viewer green | each failing suite's own code | as above | superseded by 48368579387 |
| `test-run` | 48368579387 (006b88142e) | motions 35 tests in 25 files (Base, Gesture, Intercept, Meeting, Reach x3, Repeat, Step, Weapon, WeaponStageBlade, SeatedTransitions, Grappling, Gait x2, Court, MartialArt x2, Throwing, Touch, `prepareFitHumanLimb`, `MartialArtStancePhrase`, `seatedTransitionsCrossAnkleOverKnee`, `prepareStandingExercise` x3, `prepareCrossing`, `prepareHumanArmTrajectoryEvaluate` x2, `prepareHumanArmTrajectoryPlayback`, martial-art `plan`, `prepareMountHang` x2); archetypes `createBowArchetype.test.ts`; engine `AutoMovieEnginePopulationRuntime.test.ts` | each failing suite's own code | motions path owners; archetypes motion-visual; engine motion-core | open; render, viewer (render-perf's 9 fixed), config, evidence, cli, human, ingest, template, recovery and gallery green |

### Website bake 48357533464

- Worker failure: `talking-hands` `RangeError: Invalid array length` at `readHumanArmFrameGrid.ts:42` (`times.push`), from `gesture-hands/planned.ts:43` through `humanArmPlannedPlanned.ts:178` and `humanArmTrajectoryGrid.ts:14`. 9378ae0087's `Number.isFinite` refusal in that function does not reach it: the instants are finite, and one span end lies so far past its start that `ceil((end - start) / STEP)` exceeds the array limit. The cause is the gesture stroke's span instant (motion-core).
- Timeouts at the 120 s take budget, each profiled over its last 20 s in this run's log: `shoulder-greeting` and `carried-off` spend 79.6% and 82.4% inclusive in `optimiseHumanArmTrajectoryStretch` from `prepareHumanTouchAction` (KKT refactorization and 18-20% garbage collection); `knights`, which threw `DataCloneError` before 9378ae0087 replaced `structuredClone` in `prepareHumanPostureRawTranslated.ts`, spends 79.2% in `humanSwordThrustThrust.plan` under `preparePaceHumanMotion`'s pacing attempts. Routed to motion-core in the dossier.
- Unexpected scene refusals by owner (reasons: `gh run view 48357533464 --log | grep "refused scene"`):
  - motion-core (arm planner, reach, lean, base kernels): sabre-bout `red.enGarde`, stage-brawl `ned.touch` (goal 16 mm past the arm), dojo `sensei.martialArt#2`, picnic `max.handToFace`, farewell `uli.shoulderPat`, load-the-washer `resident.operate`, wine-toast `val.fistBump#2`, parade `s1.rest`, upper-hammer `pat.useTool`, victory-lap-low-five `w3.firmPress`, firing-range `f1.fire`, range-counter `eve.fire`, sword-drill `ari.fencingCut`, goodnight `kid.flickOff`, lifts-and-carries `hux.bearing`, stairs-and-ladder `fin.stepOver` (obstacle pose).
  - motion-everyday: arm starts inside the hips proxy (left-luggage `att.wipe`, drop-test `photographer.victorySign`, victory-lap `w2.thumbsUp`); stance misses (gym-floor `di.hangingKneeRaise` 62.7 mm, core-class `ha.birdDog` 99.0 mm, mat-work `quin.bicycleCrunch` 28.1 mm); ride-out `rid.sitCarried`; stuck-sled `ath.pushPull` (#4896/#4944, bound command, so no mark can hold it).
  - motion-combat: kickboxing-round `blu.jab` cut window, boxing-counters `bea.defend` reads no jab, sparring `blue.defend#2` 10 ms early, boxing-class `m2.leadHook` elbow, knife-drill `cal.fencingCut` 28 mm, low-table-scramble `ath.aerialJump` vertical push, collect-and-shoot `nia.throwBall`, swimming `ula.floating` entry.

## Peer-diff audit of tests, tolerances, lint and workflows

Each commit since 5258aa6bcc that touches a test, a tolerance, a lint rule or a workflow, read as a diff:

| Commit | Change | Finding |
| --- | --- | --- |
| 9378ae0087 | `test.skip` on 9 tests active at its parent: `AutoMovieMotionHumanFirearm.test.ts:164`, `AutoMovieMotionHumanFencing.test.ts:94,115,123`, `AutoMovieMotionHumanMelee.test.ts:133,160`, `AutoMovieMotionHumanStageFight.test.ts:88,139`, `AutoMovieMotionHumanStrikeKick.test.ts:46` | weakening: the commit body ("Verification delegated to CI") states none of them; each comment names a motion-core cause |
| 9378ae0087 | `AutoMovieMotionHumanReaction.test.ts:246` dodge step 0.3 m to 0.15 m on both sides of the comparison | weakening: the input is narrowed with no stated cause; the bake refuses the `dodge` trial on the same head |
| 9378ae0087 | `SCENES_FIGHT.ts:140` bar-fight dodge 0.3 m to 0.15 m | weakening of the scene; restored to 0.3 m in f309b02055 (the scene keeps its #4940 mark) |
| 9378ae0087 | `AutoMovieMotionHumanStageFight.test.ts:31` partner 0.45 m to 0.55 m, in the tests it then skips | input change under a skip; recheck when the skip lifts |
| 9378ae0087 | `readHumanArmFrameGrid.ts` throws a refusal on a non-finite instant | a runtime finite-number guard, which the project forbids; it does not reach the talking-hands cause (finite instants) |
| 9378ae0087 | body-fit `REQUIRED_CONTACT_PRECISION` 1e-7 m to 1e-4 m in three suites, `marked.l` 0.0001 to 0.1 | consistent: 8e799e6ca2 (#5004) reads sco's `cnt_tolerance` 1e-4 in trajopt's metre rows (`HUMAN_BODY_FIT_SEQUENTIAL_CONVEX.ts`), 0.1 in the fit's millimetre rows |
| 76254a6cbd | removes the #5003 heel-roll test and its JSDoc | stated in the body: the implementation never landed |
| cec535afb5, f1aad31e82, 40d4a2b7fa | `heroesMaterialized` tests deleted with the module (#5041); bow hinge and catenary expectations rewritten | consistent with the source change |
| e6dc51b9db | `prepareAbductionRange.test.ts` renamed to `prepareFlexedRange.test.ts` with an axis argument; new external-rotation coupling cases in it and in four joint-ROM and swivel suites | consistent: the range now serves `twistFlexed` as well as `abductionFlexed` (#4369); no expectation loosened |
| 006b88142e | `inspectProductionCheckCapture.test.ts`, `runProductionCheck.test.ts`: a retained still's row carries `fileSha256` of its bytes instead of a raster hash | consistent with the capture record judged by file digest only |
| 56cec15451 | deletes the `planProductionJob` case for a guide-pass deliverable without a pass | tasked removal stated in the body (#5036 step 2 makes that input unwritable); the `legacyGuidePass` default it covered stays in `planProductionJob.ts:145` until step 3 removes it |
| 9e9ce546fc | deletes `prepareChokuZukiPath.test.ts` with its module; two plan tests read `.plan` | consistent; the keyed arms and `frontStance` enter with no case of their own (motion-combat) |
| 65e7d3bd3a, 50d6c2caf6, 5a9aa0f102, 9158d8ac53, f6adc10a9d, efaa72db72, 048c7d7a67, 9e9668fa00, 6ee83dbbd5, b861043771 | messages, drawn release read from the plan, tips about their own hinges, torso-only mail, split grappling rows, new cases | consistent: same tolerances, each change follows its source change and is stated in its body |
| e586e3d7f9 | gauntlet cell test rewritten for the cuff at +Y, the fingers at -Y and the thumb on +Z; the met23256 mirror assertion replaced by one that every hand wall has its mirror across X | consistent: the body states the walls are symmetric across X, so the left-hand mirror is a no-op; same 1e-12 tolerance; a new open-cuff assertion |
| 994217283e, c74da51315 | the usage test reads every command option table and render's request keys; new sound-event cases in three render suites | consistent: tests widened, none removed |

## #4994 skip census

2026-12-10 03:00, HEAD 407ec04227: 20 `Skipped until #4994` sites in 11 files. Mat 5 (supine rows), Fencing 3, Melee 2, StageFight 2, WeaponStageBlade 2, Firearm 1, StrikeKick 1, Phases 1, wipe 1, humanCoupledSupportWalk 1, `mountInspectorScene.test.ts` 1. Nine of them entered in 9378ae0087 (above).

## #4883 vacuous-pass audit

Pattern scan of every `*.test.ts(x)` under `packages`, `gallery`, `website` and `config` (2026-12-10 03:00):

- `test.todo`, `skipIf`, `runIf`: none. `test.skip`: only the #4994 census sites.
- An early `return` inside a test: every site follows an assertion of the same condition (type narrowing) or is a `forEach` continue or a fixture's recursion.
- A loop over a filtered collection: every site collects findings asserted empty or counts its checks and asserts the count.
- A swallowing `catch {}`: `packages/engine/src/physics/AutoMovieEnginePhysics.test.ts:2929,3079,3100` treat any thrown error as the expected refusal, so a crash in `Playback.decode` passes as a refusal. Routed to motion-core.
- Earlier rounds: `website/src/**/*.test.ts` and `packages/evidence/src/**/*.test.ts` read in full, no vacuous pass.

## #5009 duplicate tests

Tests whose bodies are identical once `AutoMovie<Name>.` qualifiers and whitespace are removed, in two files:

| Test | Same body in | Owner |
| --- | --- | --- |
| `engine/src/internal/collision-validation/measureSweptCapsuleCollision.test.ts:9` | `engine/src/validation/AutoMovieEngineCollision.test.ts:211` | motion-core |
| `engine/src/internal/mesh-ray-query/createMeshRayCaster.test.ts:18` | `engine/src/geometry/AutoMovieEngineGeometry.test.ts:477` | motion-core |
| `engine/src/internal/mesh-deformation/createMeshDeformer.test.ts:156,340` | `engine/src/geometry/meshDeformation.test.ts:163,347` | motion-core |
| `engine/src/internal/model-contacts/measureModelCrossings.test.ts:13,195` | `engine/src/geometry/modelCrossings.test.ts:12,194` | motion-core |
| `engine/src/internal/keyframes/clip-playback/prepareSampleClipSequence.test.ts:10,66` | `prepareClipSequenceSelections.test.ts:6,62` (same folder) | motion-core |
| `motions/src/internal/standing-transitions/standingTransitionsTakeAKnee.test.ts:16,26` | `standingTransitionsKneelBriefly.test.ts:15`, `standingTransitionsKneelSit.test.ts:26` | motion-everyday |

Near-duplicates (same title, at least 60% shared lines): `engine/src/geometry/triangleRegionSelection.test.ts` and `engine/src/internal/triangle-regions/selectTriangleRegion.test.ts`; `physical-playback/prepareCompletedPhysicalOwnership.test.ts` and `prepareSamplePhysicalOwnership.test.ts`; `prepareCompletedPhysicalPlaybackBreaks.test.ts` and `prepareLivePhysicalPlaybackBreaks.test.ts` (motion-core); `motions/src/internal/meeting-timing/motionMeetingMet.test.ts` and `prepareMotionMeeting.test.ts` (motion-core); `archetypes/src/internal/hand-tool-geometry/prepareHandToolDraw.test.ts:16` and `prepareLongImplementDraw.test.ts:42` (motion-visual). Each owner keeps the test at the contract's owner and deletes the copy.

Step 2 (tests that assert nothing a reader relies on) in tests-ci's paths: every config, evidence, gallery and website suite read in full on 2026-12-10. One finding: `website/src/motions/package/MotionInventory.test.ts` judged the gallery's `MotionInventory` from the website suite, beside no module of its name; moved once to `gallery/src/motions/package/MotionInventory.test.ts` in ef3365a967. `SceneBuildTypes.test.ts` holds only `expectTypeOf` assertions, which the test build checks. The package owners' suites are routed in the dossier.

## #4299 bake keys

`bakeCache.fingerprint()` hashes the six SDK trees, the gallery, the lockfile and the loaded module closure of `TakeCompute`/`BakedTake`; a take key adds the scene rate and the whole composition. Every take loads the same closure (package roots re-export every template through `export *`), so the closure is no per-take key.

Measured alternatives (Node 22, inline experiment on an inlined three-call hot loop, 5 x 2e7 iterations, 2026-12-10 02:58):

| Trace | Time | Sound |
| --- | --- | --- |
| none | 0.92 s | - |
| V8 precise coverage, `callCount: true`, function granularity | 18.0 to 20.1 s | yes: a reset per `takePreciseCoverage` reports exactly the functions run since |
| V8 precise coverage, `callCount: false` | 2.9 s | yes |
| best-effort coverage | 0.92 s | no: an inlined callee's invocation is not counted |

A take already runs up to the 120 s budget, so a 3x to 20x trace cost rules out an observed trace. A static manifest (a bundler's tree-shaken input set per template entry) is no smaller either: no package declares `sideEffects: false` and every root re-exports with `export *`, so a bundler keeps every module the root reaches. A per-take key would need a package-side change first: law families loaded lazily behind a registration manifest, or packages declared side-effect free so a bundler's per-entry input set is the take's closure.

Verdict: #4299 is closed as unreasonable (closing comment 2026-12-09T17:39Z). The SDK's package architecture is not changed to serve a bake-cache key, so the bake keeps the shared closure fingerprint. Lazy law families or a `sideEffects: false` declaration need their own issue, filed for a production or CLI cost measured first.

## #5017 causes

| Scene | State on d11c6a7bab | Owner |
| --- | --- | --- |
| talking-hands | `Invalid array length` (above) | motion-core |
| knights | timeout after 9378ae0087's copy-on-write translator | motion-core, motion-combat (`stageBladeFootwork`) |
| shoulder-greeting | timeout, arm trajectory stretch optimisation | motion-core |

The bake reports authored refusals, unexpected refusals, worker failures and timeouts apart (f26b50e447), prints a thrown non-`Error` value with its type, and profiles a take that overruns its budget (`bakeTakeProfile.ts`, also in the scene checks since 41cec07b9c).

## Campaign-only CI (remove before merging PR #5016)

| Where | What | Why |
| --- | --- | --- |
| `cancel-in-progress` of `build`, `e2e`, `test-build`, `test-run`, `website` | `&& github.head_ref != 'campaign/performance'` (lines tagged `campaign-only`) | many workers push every few minutes; cancelled runs never finished |
| `.github/workflows/campaign-capture.yml` | every case's verdicts on the default heap and the round's software-drawn batch; artifacts `capture-logs` and `capture-media` | #4861, #4991 and the visual review of exercise, dance and mat |
| `.github/workflows/campaign-cli-startup.yml` | the installed CLI's cold and warm `--version`, `--help`, `create` at merge base and head, then capture and render wall time in a generated production; artifact `cli-startup` | #5019 and #4982's host side |

`website.yml`'s `Unit tests` step stays (#4883). #5033 tracks the removal; every marker names it.

## Open items from the hardcoding audit

- `gallery/src/motions/package/MotionInventory.ts` binds 80 internals of `packages/motions/src/internal/**` by relative path, so the gallery shows calls a production cannot make (#4882). Each owner publishes the act and moves the binding to the public name.
- `gallery/src/checks/check{VehicleScenes,Tourists,FarewellScene,EverydayScenes}.ts` read motions internals (`collider-audit` tangle and partner contact, `HUMAN_FOOT_BEARING`, seated `point`); they need public audit readers from motion-core (and motion-everyday's seated `point`), requested in the dossier on 2026-12-10.
- `gallery/src/playground/data/playgroundActionParams.ts` injects the cast `sex` for `athletics`/`sprintStart` until motion-combat reads the stratum from the body.
- `.github/workflows/evidence.txt`: the evidence workflow is switched off by its extension since #4331/#4651; re-enabling it is the user's scope decision.
