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

## Round 8 (2026-12-10 09:37 KST, head 1a50d7719b)

1a50d7719b is the first head after the master merge 667e992da7 (#5005), so every workflow ran on it. `build` 48434398943 and `campaign-cli-startup` 48434399042 passed, which verifies 30ac0a64a5's `FORM.ts` fix and #5058's three ES builds. `test-build` no longer reports cdf7d7d999's TS2322. Every command of the CLI end-to-end step (f378eeca14) exited 0 (artifact `cli-startup`, `production.md`):

- `create --workspace` 7.1 s, the workspace install 1.4 s, `add shorts/demo` 0.7 s, the member install 4.0 s and `pnpm --filter demo run build` 21.3 s;
- `inspect` to its address 1.5 s, `review --seconds 2` 7.0 s and `check --json` 1.0 s.

The production's `automovie test` loads engine's `lib/index.mjs` and neither engine's nor interface's `lib/index.js`.

| Check | Run | Failure | Cause | Owner | State |
| --- | --- | --- | --- | --- | --- |
| `test-build` | 48434399188 | TS12028 `evidence/singular` at `test/src/benchmarks/motion/ownerCounters.cts:18`, TS13354 `evidence/documented` at `:27` and `:28` | 362d1c4751 exported `ICollisionSyncFrame` beside `ownerCounters` and left two of its members undocumented | tests-ci | fixed in 95ace8cb58: the interface has its own documented file |
| `test-build` | 48434399188 | TS2339 at `persistentCollisionWorld.test.ts:201` (`unboundedParts`) | b861043771 removed the field and left the test reading it | render-perf | open (triage-wiki's #5027 line) |
| `test-run`, #5064 step | 48434399194 | `ttsx: project check failed` on the four errors above, so the scenario never ran | the step ran `ttsx src/index.ts`, whose project check covers the whole test program | tests-ci | fixed in 95ace8cb58: `ttsx --noCheck`, with `test-build` as the type gate |
| `test-run`, unit suites | 48434399194 | motions 43 tests in 28 files; engine 1; render 2 | listed by owner below | as listed | open; config, evidence, cli, human, archetypes, ingest, template, recovery, viewer, interface and gallery pass, so cdf7d7d999's bindings and 10c59b94f6's mail wall pass |
| `e2e` | 48434399122 | `test_sdk_motion_compose`: `a.stand#1` slip 7.6 mm over 5 mm at 1.79 s, loose 56.3 mm over 50 mm at 1.13 s (left foot) | a composed stand's feet are not held planted (#5018) | motion-core | open. The production's `automovie build` transformed 16,033 modules in 24.58 s, against 23,391 in 29.38 s before #5058 (48323457390) |
| `website`, `campaign-capture` | 48434398903, 48434399085 | running at 09:37 | | | read next round; the latest completed bake is below |

`test-run` 48434399194 failures by owner (`gh run view 48434399194 --repo samchon/automovie --log-failed`):

- motion-core (22): round 7's 21 (Base x3, Gesture chin lift, Intercept, Meeting mixed rig, Reach ankle cross and strike keys, Repeat meeting stroke, Step locomote turn, Weapon strike, `prepareFitHumanLimb`, `prepareCrossing`, `prepareHumanArmTrajectoryEvaluate` x2, `prepareHumanArmTrajectoryPlayback`, `prepareMountHang` x2, Gait x2, Touch shoulder pat). Also Reach "Exercise hand and held-prop reaches and their public input refusals", which ran out its 120 s at 177.6 s; it took 118.7 s in 48380464973, already at the limit. The whole Reach file took 500.9 s against 331.2 s, so this runner was slower. Between the two heads, motions source changed only by 30ac0a64a5's type and engine only by master's skinning, so the cost is the test's own.
- motion-combat (16): round 7's 15 (WeaponStageBlade hanging guard, Firearm shot, Fencing x3, Melee x2, StageFight x3, StrikeKick, Reaction rows, Court defender, `prepareSprintStart` x2). Also Throwing "a catch's give replays its seed, varies by another, and spreads wider for a novice": 130.9 s against 120 s, 78.4 s in 48380464973.
- motion-everyday (5): SeatedTransitions, `seatedTransitionsCrossAnkleOverKnee`, `prepareStandingExercise` x3.
- motion-core: engine `AutoMovieEnginePopulationRuntime.test.ts`, which 4d49c901a2 rewrites to the slot shape c39a0df988 compiles.
- render-perf: `persistentCollisionWorld.test.ts` and `selectFilmSubject.test.ts`, as in round 7.

Queued on 2aeeee1283 (pushed 09:31 KST): `build` 48440540434, `test-build` 48440540551 (finished 09:38: only render-perf's `unboundedParts` remains, so 95ace8cb58's lint fix holds), `test-run` 48440540451, `e2e` 48440541050, `website` 48440540441, `campaign-cli-startup` 48440540429 and `campaign-capture` 48440540487.

### Website bake 48370041768

- Worker failure: `talking-hands` `RangeError: Invalid array length` at `readHumanArmFrameGrid.ts:42`, unchanged since 48357533464: one span end of the gesture stroke lies so far past its start that `ceil((end - start) / STEP)` exceeds the array limit. The scene checks' "Another seed" take of the same scene runs out its 300 s budget with 85% of self time in `motionHumanArmPlannedReads.ts:46` and `:66` (`at`), the reads over that grid. One cause (motion-core, #5017).
- Timeout: `knights` at the 120 s take budget, 25.6% garbage collection and the rest spread over KKT substitution and refactorization (`prepareKktFactor.ts:188,275,431`), GJK probes, `prepareCrossing.ts:88` and `prepareHumanArmOvershoot.ts:162`, under `humanSwordThrustThrust.plan` replanned per pacing attempt (motion-core, cc motion-combat).
- `shoulder-greeting` and `carried-off` no longer time out: they refuse (`a.touch#1` arm overlaps the partner by 18.5 mm; `fir.comfort#1` no arm configuration at 3.817 s).
- Unexpected scene refusals by owner (reasons: `gh run view 48370041768 --repo samchon/automovie --log | grep "refused scene"`):
  - motion-core (arm planner, reach, lean, base kernels): sabre-bout `red.enGarde`, stage-brawl `ned.touch` (goal 16 mm past the arm), dojo `sensei.martialArt#2`, picnic `max.handToFace`, farewell `uli.shoulderPat`, load-the-washer `resident.operate`, wine-toast `val.fistBump#2`, parade `s1.rest`, upper-hammer `pat.useTool`, victory-lap-low-five `w3.firmPress`, firing-range `f1.fire`, range-counter `eve.fire`, sword-drill `ari.fencingCut`, goodnight `kid.flickOff`, lifts-and-carries `hux.bearing`, stairs-and-ladder `fin.stepOver` (obstacle pose), shoulder-greeting `a.touch`, carried-off `fir.comfort`.
  - motion-everyday: arm starts inside the hips proxy (left-luggage `att.wipe`, drop-test `photographer.victorySign`, victory-lap `w2.thumbsUp`); stance misses (gym-floor `di.hangingKneeRaise` 62.7 mm, core-class `ha.birdDog` 99.0 mm, mat-work `quin.bicycleCrunch` 28.1 mm); ride-out `rid.sitCarried`; stuck-sled `ath.pushPull` (#4896/#4944).
  - motion-combat: kickboxing-round `blu.jab` cut window, boxing-counters `bea.defend` reads no jab, sparring `blue.defend#2` 10 ms early, boxing-class `m2.leadHook` elbow, knife-drill `cal.fencingCut` 28 mm, low-table-scramble `ath.aerialJump` vertical push, collect-and-shoot `nia.throwBall`, swimming `ula.floating` entry.
- Motion trial refusals: `aerialJump` (vertical push), `karatePunches` (left arm 32.4 mm into the thigh at 5.842 s) and `racket` (`readyPosition` has no law, #4862) are motion-combat's; `crouchWalk` (route 6.443 s against a 3.5 s phase) is motion-core's; `bicycleCrunch`, `lyingLegRaise` (left foot 28.2 mm), `russianTwist` (10.0 mm) and `birdDog` (left hand 20.3 mm) are motion-everyday's.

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
| 6e217cc444 | `AutoMovieMotionHumanStrikeKick.test.ts`: the kick asserts the nearest segment and no weapon instead of a fixed segment, and gains heel assertions | consistent: `Weapon.strike` reads the nearest segment of an unarmed limb, so the earlier fixed-segment expectation named an implementation choice; no tolerance moved |
| 0c919ed04c | lifts the 9 skips of 9378ae0087 and restores the dodge step to 0.3 m and the stage-fight partner to 0.45 m | consistent: it reverts the weakenings above; 15 of the restored tests fail in `test-run` 48380464973 and stay motion-combat's (dossier) |
| 09a4248a00 | `campaign-cli-startup.yml` times the production's dev preview and counts the SDK builds its test loads, both `continue-on-error` | consistent: campaign-only measurement steps beside the other timed ones; no check relaxed |
| 10c59b94f6 | `armourMailWall.test.ts` passes the record's box instead of its spread, and adds "refuses a fitted body whose shell outgrows the record's depth" | consistent: the call follows the new signature, the failing "more steel than the record's whole box" case is unchanged and passes on the fix, and one case is added |
| 8a4bda2657 | `AutoMovieEnginePhysics.test.ts`: the three `try { ... } catch {}` refusal loops now record each refusal's type and message, or `accepted`, and compare the list with the refusals the contract names | strengthens: a crash no longer passes as a refusal; settles #4883's one finding |
| 6252543828 | deletes #5009 step 1's engine duplicates (collision, geometry, `meshDeformation`, `modelCrossings`, `triangleRegionSelection`, clip-sequence selections) and the meeting-timing delegator's copy of `motionMeetingMet`'s two tests | consistent: every deleted title is present in its kernel suite (`measureSweptCapsuleCollision`, `createMeshRayCaster`, `createMeshDeformer`, `measureModelCrossings`, `selectTriangleRegion`, `prepareClipSequenceSelections`, `motionMeetingMet`) |
| 4d49c901a2 | the population runtime test asserts the twelve slot keys on every slot of every set kind instead of the legacy short slot | strengthens: it asserts the compiled shape |
| 726b013312 | the arm trajectory readers' fixture decomposes each arm bone's identity at the T-pose bind instead of encoding zero clinical angles | consistent: the fixture follows the rig's rest; no tolerance moved |
| 0c3f844381 | deletes 8 tests from `prepareHandToolDraw.test.ts` and `prepareLongImplementDraw.test.ts` (band draws per kind, midpoints, fixed values, refusals, the knife and rod read models) | consistent with #5009 step 2: each contract stays at its owner, read: `drawArchetypeDimensions.test.ts` (midpoint, seeded draw, endpoint and other-variant refusals), `selectArchetypeCatalogueModel.test.ts` (first entry unseeded, refusal of a dimension the entry supplies), `createTableKnifeArchetype.test.ts` and `createFishingRodArchetype.test.ts` (each read model whole) |

## #4994 skip census

2026-12-10 09:37, HEAD 2aeeee1283: 11 `Skipped until #4994` sites in 6 files, unchanged since cb27edfbf2. Mat 5 (supine rows), WeaponStageBlade 2, Phases 1, wipe 1, humanCoupledSupportWalk 1, `mountInspectorScene.test.ts` 1. 0c919ed04c lifted the nine of 9378ae0087. The working tree holds one site fewer, a peer's uncommitted lift.

## #4883 vacuous-pass audit

Pattern scan of every `*.test.ts(x)` under `packages`, `gallery`, `website` and `config` (2026-12-10 03:00):

- `test.todo`, `skipIf`, `runIf`: none. `test.skip`: only the #4994 census sites.
- An early `return` inside a test: every site follows an assertion of the same condition (type narrowing) or is a `forEach` continue or a fixture's recursion.
- A loop over a filtered collection: every site collects findings asserted empty or counts its checks and asserts the count.
- A swallowing `catch {}`: `packages/engine/src/physics/AutoMovieEnginePhysics.test.ts:2929,3079,3100` treated any thrown error as the expected refusal, so a crash in `Playback.decode` passed as a refusal. motion-core's 8a4bda2657 asserts each refusal's message instead.
- Rescan at 2aeeee1283 (09:37): no swallowing `catch`, `only`, `todo`, `skipIf` or `runIf` in any suite, and no `skip` outside the #4994 census. The audit's one finding is fixed; #4883 is resolved once the engine suite passes in `test-run` 48440540451.
- Earlier rounds: `website/src/**/*.test.ts` and `packages/evidence/src/**/*.test.ts` read in full, no vacuous pass.

## #5009 duplicate tests

Tests whose bodies are identical once `AutoMovie<Name>.` qualifiers and whitespace are removed, in two files. motion-core's 6252543828 removed every engine copy and the meeting-timing copy, keeping each at its kernel; motion-visual's 0c3f844381 removed the hand-tool draw copies. Open at 2aeeee1283:

| Test | Same body in | Owner |
| --- | --- | --- |
| `motions/src/internal/standing-transitions/standingTransitionsTakeAKnee.test.ts:16,26` | `standingTransitionsKneelBriefly.test.ts:15`, `standingTransitionsKneelSit.test.ts:26` | motion-everyday (deletions staged, not committed, at 09:37) |

Near-duplicates (same title, at least 60% shared lines), open: `engine/src/internal/physical-playback/prepareCompletedPhysicalOwnership.test.ts` and `prepareSamplePhysicalOwnership.test.ts`; `prepareCompletedPhysicalPlaybackBreaks.test.ts` and `prepareLivePhysicalPlaybackBreaks.test.ts` (motion-core). 6252543828 removed `triangleRegionSelection.test.ts`.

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

| Scene | State on 983fa57fc1 (bake 48370041768) | Owner |
| --- | --- | --- |
| talking-hands | `Invalid array length` at `readHumanArmFrameGrid.ts:42`; its "Another seed" scene check runs out 300 s in the reads over the same grid (`motionHumanArmPlannedReads.ts:46,66`) | motion-core |
| knights | timeout at 120 s: 25.6% garbage collection, KKT refactorization and GJK probes under `humanSwordThrustThrust.plan` replanned per pacing attempt | motion-core, motion-combat (`stageBladeFootwork`) |
| shoulder-greeting | no longer a timeout: refuses `a.touch#1` (arm overlaps the partner by 18.5 mm) | motion-core |
| carried-off | no longer a timeout: refuses `fir.comfort#1` (no arm configuration at 3.817 s) | motion-core |

The bake reports authored refusals, unexpected refusals, worker failures and timeouts apart (f26b50e447), prints a thrown non-`Error` value with its type, and profiles a take that overruns its budget (`bakeTakeProfile.ts`, also in the scene checks since 41cec07b9c).

## Campaign-only CI (remove before merging PR #5016)

| Where | What | Why |
| --- | --- | --- |
| `cancel-in-progress` of `build`, `e2e`, `test-build`, `test-run`, `website` | `&& github.head_ref != 'campaign/performance'` (lines tagged `campaign-only`) | many workers push every few minutes; cancelled runs never finished |
| `.github/workflows/campaign-capture.yml` | every case's verdicts on the default heap, the round's software-drawn batch, and the rest animals, seats and entity archetypes (c1445bd7a1); artifacts `capture-logs` and `capture-media` | #4861, #4991, #5028 and the visual review of exercise, dance and mat |
| `.github/workflows/campaign-cli-startup.yml` | the installed CLI's cold and warm `--version`, `--help`, `create` at merge base and head; capture, render and dev-preview wall time and the SDK builds `automovie test` loads in a generated production; then `create --workspace`, `add`, a member build, `inspect`, `review` and `check --json` with each exit status and wall time (f378eeca14); artifact `cli-startup` | #5019, #5026, #4982's host side and the CLI end to end |

`website.yml`'s `Unit tests` step stays (#4883). #5033 tracks the removal; every marker names it.

## Open items from the hardcoding audit

- `gallery/src/motions/package/MotionInventory.ts` binds 68 internals of `packages/motions/src/internal/**` by relative path, so the gallery shows calls a production cannot make (#4882). Each owner publishes the act; tests-ci moves the binding to the public name in the round it lands. cdf7d7d999 moved the 34 strikes, `perturb`, and `Firearm.draw` and `holster` (gallery acts `draw` and `holster`) to their public rows, and named `frontStance` as a public `martialArt` kind.
- `gallery/src/checks/check{VehicleScenes,Tourists,FarewellScene,EverydayScenes}.ts` read motions internals (`collider-audit` tangle and partner contact, `HUMAN_FOOT_BEARING`, seated `point`); they need public audit readers from motion-core (and motion-everyday's seated `point`), requested in the dossier on 2026-12-10.
- `gallery/src/playground/data/playgroundActionParams.ts` injects the cast `sex` for `athletics`/`sprintStart` until motion-combat reads the stratum from the body.
- No CI workflow runs the three older scenarios under `test/src/integration/` (`motion-take`, `production-check`, `prop-exchange`): `test-build` only type-checks them, and bd14446dfc's `test-run` step runs only #5064's scenario. Whether they join CI is triage-wiki's call.
- `.github/workflows/evidence.txt`: the evidence workflow is switched off by its extension since #4331/#4651; re-enabling it is the user's scope decision.
