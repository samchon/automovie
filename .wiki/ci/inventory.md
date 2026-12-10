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

Type and `@ttsc/lint` errors come only from CI (user order 6): `build` compiles every package, and `test-build`'s step `Type-check the test program` checks the test program, which spans the packages' tests, `gallery/` and `test/`. Read them with `gh run view <run> --repo samchon/automovie --log-failed | grep "error"`.

## Round 9 (2026-12-10 10:00 KST, heads 1a50d7719b to 2aeeee1283)

The latest completed run of each workflow: `build` 48440540434 (2aeeee1283) and `campaign-cli-startup` 48434399042 (1a50d7719b) passed; `test-build` 48440540551 (2aeeee1283), `test-run` 48434399194 (1a50d7719b), `e2e` 48440541050 (2aeeee1283) and `website` 48434398903 (1a50d7719b) failed. `campaign-capture` 48434399085 has run since 08:51 KST. On 2aeeee1283, `test-run` 48440540451 and `website` 48440540441 are running and both campaign checks are queued. `test-build` 48440540551 no longer reports 48434399188's lint errors in `ownerCounters.cts`, which confirms 95ace8cb58.

Every command of the CLI end-to-end step (f378eeca14) exited 0 in 48434399042 (artifact `cli-startup`, `production.md`):

- `create --workspace` 7.1 s, the workspace install 1.4 s, `add shorts/demo` 0.7 s, the member install 4.0 s and `pnpm --filter demo run build` 21.3 s;
- `inspect` to its address 1.5 s, `review --seconds 2` 7.0 s and `check --json` 1.0 s.

The production's `automovie test` loads engine's `lib/index.mjs` and neither engine's nor interface's `lib/index.js`.

1a50d7719b's runners were slower than 983fa57fc1's. In `website` 48434398903 against 48370041768, every step took longer (cache restore 15 to 32 s, `Type check` 16 to 26 s, `Prepare website export` 148 to 224 s, `Unit tests` 68 to 105 s), and the 228 scene-check jobs both runs ran took 6,077 s against 3,889 s (1.56 times). `test-run` 48434399194's Reach file took 1.51 times as long as in 48380464973. That a slower runner rather than one commit caused it is an inference from the spread. Take and queue budgets are wall-clock, so on such a runner a slow take becomes a timeout.

| Check | Run | Failure | Cause | Owner | State |
| --- | --- | --- | --- | --- | --- |
| `test-build` | 48440540551 | TS2339 at `persistentCollisionWorld.test.ts:201` (`unboundedParts`) | b861043771 removed the field and left the test reading it | render-perf | fixed in 8e107d14fc (not pushed): the test asserts the whole result |
| `test-run`, #5064 step | 48434399194 | `ttsx: project check failed` before the scenario ran | the step ran `ttsx src/index.ts`, whose project check covers the whole test program | tests-ci | fixed in 95ace8cb58 (`ttsx --noCheck`, `test-build` checks the types); its first run is 48440540451 |
| `test-run`, unit suites | 48434399194 | motions 43 tests in 28 files; engine 1; render 2 | listed by owner below | as listed | open; config, evidence, cli, human, archetypes, ingest, template, recovery, viewer, interface and gallery pass, so cdf7d7d999's bindings and 10c59b94f6's mail wall pass |
| `e2e` | 48434399122, 48440032003, 48440541050 | `test_sdk_motion_compose`: `a.stand#1` slip 7.6 mm over 5 mm at 1.79 s, loose 56.3 mm over 50 mm at 1.13 s (left foot), identical on 1a50d7719b, 80212e318d and 2aeeee1283 | a composed stand's feet are not held planted (#5018) | motion-core | open. The production's `automovie build` transformed 16,033 modules in 24.58 s, against 23,391 in 29.38 s before #5058 (48323457390) |
| `website`, bake | 48434398903 | 35 unexpected scene refusals, 8 motion trial refusals, 1 worker failure, 3 timeouts | [below](#website-48434398903) | by owner below | open |
| `website`, scene checks | 48434398903 | 157 of 386 jobs failed; the queue used 2,098 s of its 2,100 s budget | [below](#website-48434398903) | by owner below | open |

`test-run` 48434399194 failures by owner (`gh run view 48434399194 --repo samchon/automovie --log-failed`):

- motion-core (22): round 7's 21 (Base x3, Gesture chin lift, Intercept, Meeting mixed rig, Reach ankle cross and strike keys, Repeat meeting stroke, Step locomote turn, Weapon strike, `prepareFitHumanLimb`, `prepareCrossing`, `prepareHumanArmTrajectoryEvaluate` x2, `prepareHumanArmTrajectoryPlayback`, `prepareMountHang` x2, Gait x2, Touch shoulder pat). Also Reach "Exercise hand and held-prop reaches and their public input refusals", which ran out its 120 s at 177.6 s; it took 118.7 s in 48380464973, already at the limit.
- motion-combat (16): round 7's 15 (WeaponStageBlade hanging guard, Firearm shot, Fencing x3, Melee x2, StageFight x3, StrikeKick, Reaction rows, Court defender, `prepareSprintStart` x2). Also Throwing "a catch's give replays its seed, varies by another, and spreads wider for a novice": 130.9 s against 120 s, 78.4 s in 48380464973.
- motion-everyday (5): SeatedTransitions, `seatedTransitionsCrossAnkleOverKnee`, `prepareStandingExercise` x3.
- motion-core: engine `AutoMovieEnginePopulationRuntime.test.ts`, which 4d49c901a2 rewrites to the slot shape c39a0df988 compiles.
- render-perf: `persistentCollisionWorld.test.ts` and `selectFilmSubject.test.ts`, which 8e107d14fc, 9e5c91b744 and 375c3404a1 change (not pushed).

### Website 48434398903

Against 48370041768 (983fa57fc1), read with `gh run view 48434398903 --repo samchon/automovie --log | grep -E "refused |timeout |worker-failure |FAIL "`:

- `dojo` bakes: `sensei.martialArt#2` no longer refuses. The `karatePunches` trial no longer refuses.
- `shoulder-greeting` and `carried-off` refused in 98 s and 103 s there. Here both time out at the 120 s take budget, and their scene checks refuse with the same reasons, so the timeouts follow the slower runner.
- cdf7d7d999 lifted the marks of `stage-slap`, `chokehold`, `scuffle` (#4936) and `martial-forms` (#4947) when their commands landed. Each scene now refuses in all four takes inside a template (motion-combat). The marks stay lifted: `refusedUntil` sets a scene aside until a missing command lands (`website/build/scenes.ts`), and these commands exist.
  - martial-forms: `k1.workout#1` finds the left foot bearing nothing after `frontStance` follows `karatePunches`; k2 enters the same `workout` from a `frontStance` taken from standing.
  - stage-slap: `vic.backhand#1`'s right forearm passes 31.3 mm into the performer's own neck at 0.223 s; the other takes hit the partner's upper arm (27.3 mm), the own spine (1.5 mm) and the partner's thigh (63.6 mm).
  - chokehold: `xia.poke#1`'s hand sweeps 36.8 mm into yan's left forearm, which yan's `pushed` raises toward xia's index tip.
  - scuffle: `zak.hairPull#1`'s forearm sweeps 37.4 mm into abe's upper arm; with other bodies the wrist stays 26 mm beyond the arm.
- The `dodge` trial refuses `length` 0.3 m (feasible up to 0.180 m). It copies bar-fight's `act("dodge", { length: 0.3 })`, which f309b02055 restored from 9378ae0087's 0.15 m. The bound is #4941's open `Guard.prepareStep` item (motion-core).
- `rescue` "Other bodies" killed its scene-check worker: `Reached heap limit`, the last garbage collection at 4,043 MB, after that worker had run takes for 25 min. Whether the take needs that heap or earlier takes left it is unknown. From this round each completed take's report line ends with its worker's heap in use, so the next run shows which (tests-ci).

Every red by owner:

- motion-core: worker failure talking-hands (`Invalid array length`, unchanged; its "Another seed" scene check times out at 300 s); timeouts knights, shoulder-greeting and carried-off; refusals sabre-bout `red.enGarde`, stage-brawl `ned.touch` (goal 16 mm past the arm; the novice take's path turns too sharply at 0.819 s), picnic `max.handToFace`, farewell `uli.shoulderPat`, load-the-washer `resident.operate`, wine-toast `val.fistBump#2`, parade `s1.rest`, upper-hammer `pat.useTool`, victory-lap-low-five `w3.firmPress`, firing-range `f1.fire`, range-counter `eve.fire`, sword-drill `ari.fencingCut`, goodnight `kid.flickOff`, lifts-and-carries `hux.bearing` and stairs-and-ladder `fin.stepOver`; trials `crouchWalk` and `dodge`. Scene checks only: fall-and-rise's held palm (`touch`, `kind: "hold"`, on `hipRight`) 18.4 mm off the hip (17.4 mm with other bodies), red in 48370041768 too; reload-drill "Other bodies" `fil.touch#1` goal 9 mm past the left arm; shoulder-greeting "Other bodies" `b.handshake#1` finds no shared turn; knights "Another seed" `tor.lunge#1` sync still moves 1.17e-5 s after 27 rounds.
- motion-combat: martial-forms, stage-slap, chokehold and scuffle (above); kickboxing-round `blu.jab` cut window, boxing-counters `bea.defend` reads no jab, sparring `blue.defend#2` 10 ms early, boxing-class `m2.leadHook` elbow, knife-drill `cal.fencingCut` 28 mm, low-table-scramble `ath.aerialJump` vertical push and swimming `ula.floating` entry; trials `aerialJump` and `racket`. Scene checks only: knights "Other bodies" `tor.flinch#1` needs the right hand, which holds `swordT` (flinch closes both fists before the face); carried-off "Other bodies" `gst.borne#1`, which flinch declares no cut window into.
- motion-everyday: the arm starting inside the hips proxy (left-luggage `att.wipe`, drop-test `photographer.victorySign`, victory-lap `w2.thumbsUp`, and upper-bench-break "Other bodies" `lee.wipe`); stance misses (gym-floor `di.hangingKneeRaise` 62.7 mm, core-class `ha.birdDog` 99.0 mm, mat-work `quin.bicycleCrunch` 28.1 mm); ride-out `rid.sitCarried`; stuck-sled `ath.pushPull` (#4896); trials `bicycleCrunch`, `lyingLegRaise`, `russianTwist` and `birdDog`. Scene checks only: floor-circuit "Other bodies" `ana.pushUp#1` left foot 232.1 mm off its target; rescue's novice `res.walk#1` finds the right foot bearing nothing after `kneelBriefly`.

Scene records tests-ci changed after this run, which no CI run has played yet: collect-and-shoot's `nia` shoots at the ring with `setShot` instead of an overarm `throwBall`, which no throw style lets reach the ring 19.6 degrees above the release line; shoot-around plays, and five-a-side waits on #4965, since #4915's `throwIn`, `setShot` and `twoHandCatch` are bound; the kickboxing round's Kai sways, parries, covers, checks, rolls and high-blocks with `defend` again (#4881).

## Peer-diff audit of tests, tolerances, lint and workflows

Each commit from 5258aa6bcc to cf31c668d1 that touches a test, a tolerance, a lint rule or a workflow, read as a diff:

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
| 4aa140c656 | the pose-pass fixture rig's arms swap sides, so its left lies at +X while it faces +Z; `derivePoseCoco18Pose.test.ts` rewrites its exact keypoints for that rig (25 assertions added for those removed); `collectPoseCoco18Skeletons.test.ts` is new | consistent: the fixture follows the humanoid convention the commit states, and every keypoint stays asserted exactly |
| 430f955c22 | deletes 10 suites (1,200 lines) of the timeline-only production entry points | consistent: the commit deletes the sources they tested (#5041) |
| e82a6668f1 | adds readback-pool and frames-in-flight tests to `queueDrawSubmission.test.ts` and `renderDrawnVideo.test.ts` | adds checks |
| 8e107d14fc | `mountInspectorScene.test.ts` lifts its #4994 skip, expects no pair row at an exact zero gap (`gap <= 0` to `gap < 0`) and adds an assertion that the pair is checked only while it penetrates; `persistentCollisionWorld.test.ts` asserts the whole result instead of `unboundedParts` | consistent: `resolveCollisionHit` documents exact contact as clear (its line 10), and both assertions are exact |
| 9e5c91b744 | adds a test that toggles a sunk prop's material in place and holds the persistent result to the cold one | adds a check |
| 375c3404a1 | the shot-effects dam grows from 2x1 to 2x2 cells, and the visibility assertion lists the hidden or empty objects | consistent: the surface draws a quad from four cell centres (`sampleFluidSurfaceGrid`), so a 2x1 dam drew nothing; the assertion keeps its condition |
| 0551838c91 | the defend fixture can place a strike row (`jab`) instead of `punch`, with a new case that a late cover refuses a jab row as it does the lead straight; the strike rows test asserts each row's family | adds checks |
| 864d3b932b | adds a redirected round kick that strikes with the leg the cut kick lifted, and refuses the other leg | adds a check |
| cf31c668d1 | renames one `instanceMatrix.test.ts` case | no assertion changed |
| f1143c42ce | the MP4 probe tests read the sample count and coded size where the probe now reports them once; the 47-sample profile case refuses on `samples.lastDts` instead of `samples.count` | consistent: the case still refuses, on the one field that now carries the count |
| 14db01ff25 | the usage test adds the check options and a case that each has its own entry | adds checks |
| 445bb217b3 | the forced scaffold test adds a retired instruction that `--force` removes and a workspace case that removes nothing | adds checks |
| 8c08d7051a | the draw page tests expect the entry's warm-up before close and read the entry script by its new field; `settleProductionPageDependencies.test.ts` is new | consistent with the source change; adds checks |

## #4994 skip census

2026-12-10 10:00, HEAD 375c3404a1: 10 `Skipped until #4994` sites in 5 files. Mat 5 (supine rows), WeaponStageBlade 2, Phases 1, wipe 1, humanCoupledSupportWalk 1. 8e107d14fc lifted the `mountInspectorScene.test.ts` site. 0c919ed04c lifted the nine of 9378ae0087.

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

| Scene | State on 1a50d7719b (`website` 48434398903) | Owner |
| --- | --- | --- |
| talking-hands | unchanged: `Invalid array length` at `readHumanArmFrameGrid.ts:42`; its "Another seed" scene check runs out 300 s in the reads over the same grid (`motionHumanArmPlannedReads.ts:46,66`) | motion-core |
| knights | timeout at 120 s, unchanged; its scene checks add `tor.flinch#1` on the hand that holds `swordT` and an unsettled `tor.lunge#1` sync | motion-core, motion-combat |
| shoulder-greeting | a timeout again on the slower runner (a 98 s refusal in 48370041768); the scene checks show the same `a.touch#1` refusal | motion-core |
| carried-off | a timeout again on the slower runner (a 103 s refusal in 48370041768); the scene checks show the same `fir.comfort#1` refusal | motion-core |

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
