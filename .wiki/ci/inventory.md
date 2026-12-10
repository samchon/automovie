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

## Round 10 (2026-12-10 12:37 KST, heads 2aeeee1283, 066af25daa, b9fd77393c, ae1f44c458 and 4b6594ed8b)

On 066af25daa, which the lead pushed at 10:22 KST, `build` 48447809954 and `campaign-cli-startup` 48447809859 passed; `test-build` 48447809989, `test-run` 48447809999, `e2e` 48447809894 and `website` 48447809711 failed. On b9fd77393c, pushed at 10:54 KST, `build` 48452217968 passed; `test-build` 48452218134, `e2e` 48452217934 and `website` 48452217946 failed as on 066af25daa, and `test-build` adds TS2322 at `gallery/src/motions/package/MotionInventory.test.ts:13`: `IPublicNamesComplete` requires 417b2feaf7's `AutoMovieMotionHumanSport.kickBall` in `PUBLIC_NAMES`. `test-run` 48452217814 failed the same motions and cli tests as 48447809999 except Reach's "Exercise hand and held-prop reaches", which passed in 114.2 s, under its 120 s limit, and the #5064 scenario passed 1/1 in 22.9 s inside a 4 min 26 s step. `campaign-cli-startup` passed on b9fd77393c (48452217955) and ae1f44c458 (48455450336). `campaign-capture` 48434399085 (1a50d7719b) has held the workflow's concurrency group since 08:51 KST and reached its last verdict step at 10:58 KST, whose 75 min limit ends it by 12:14 KST; a group keeps one pending run, so each newer head's run displaced the one waiting (80212e318d's through ae1f44c458's were cancelled), and 4b6594ed8b's 48459747998 waits. On 2aeeee1283, `test-run` 48440540451 and `website` 48440540441 completed. The lead pushed ae1f44c458, which carries 281f2cdbd3, at 11:18 KST. Its `test-build` 48455450421 no longer reports the TS2769 or the TS2322 and fails only TS2554 at `gallery/src/scenes/data/SceneBuildTypes.test.ts:31` (below); `build` 48455450454 passed, and `e2e` 48455450256 failed only #5018 again. `test-run` 48455450282 failed the motions and cli tests of 48447809999, Reach's exercise test included (142.4 s); the #5064 scenario passed 1/1 in 29.4 s inside a 2 min 24 s step, whose plugin cache 281f2cdbd3 restored from `ttsc-test-build-` and saved as `ttsc-test-run-`. `website` 48455450418 lost its runner in the scene checks (below). 2c8cb6aca6 (#5068) and 3f152a1e28 are pushed in 4b6594ed8b: its `test-build` 48459748011 and `build` 48459747989 passed, and `e2e` 48459748002 failed only #5018 again. `test-run` 48459748144 failed the unit tests of 48455450282 and, the first workflow run of all four scenarios, passed three of them (motion-take 6.0 s, prop-exchange 8.8 s, template-instructions 0.1 s) and failed production-check (below), 245 s inside a 6 min 5 s step.

Confirmed on these heads:

- render-perf's fixes: `test-build` 48447809989 no longer reports 48440540551's TS2339 at `persistentCollisionWorld.test.ts:201`, and render passes all 1,663 tests in `test-run` 48447809999 (8e107d14fc, 9e5c91b744, 375c3404a1).
- The engine passes all 10,375 tests in 48440540451 and 48447809999, so 4d49c901a2's population runtime test and 8a4bda2657's refusal assertions hold (#4883).
- #5064: the step "Check the SDK names the installed instructions cite" ran `test_integration_template_instructions_cite_public_names`, which passed 1/1 in 48440540451 (30.0 s) and 48447809999 (36.4 s). In 48447809999 the step took 6 min 11 s, about 5.5 min of it building the ttsc plugins cold; 281f2cdbd3 restores and saves `test-run`'s plugin cache as `test-build` does.
- motions: Gesture chin lift, `prepareCrossing`, the three arm-trajectory tests and the Throwing catch-give timeout no longer fail.

| Check | Run | Failure | Cause | Owner | State |
| --- | --- | --- | --- | --- | --- |
| `test-build`; `website` project check | 48447809989, 48447809711, 48452218134, 48452217946 | TS2769 at `gallery/src/scenes/data/SCENES_GAMES.ts:828` and `:843`; the website stopped before its bake | 066af25daa bound `twoHandCatch` to `Throwing.catchObject`, whose `intercept` 59ed11a2ce's lexicon row also requires, and ball-yard's two catches gave none | tests-ci | fixed in 281f2cdbd3: the catches give `intercept` 0.5 s and 0.6 s; gone in `test-build` 48455450421, and `website` 48455450418 passed its project check (ae1f44c458) |
| `test-build` | 48452218134 | TS2322 at `gallery/src/motions/package/MotionInventory.test.ts:13`: `AutoMovieMotionHumanSport.kickBall` missing from `PUBLIC_NAMES` | 417b2feaf7 published `kickBall` | tests-ci | fixed in 281f2cdbd3, which names and binds it; gone in 48455450421 |
| `test-build` | 48455450421 (ae1f44c458) | TS2554 at `gallery/src/scenes/data/SceneBuildTypes.test.ts:31`: `{ ball: string }` extends `ActionParams<"kickRight">` | 281f2cdbd3's new case caught its own fix not taking effect: the fixed `{ foot: "right" }` is inferred widened, fails `F extends Partial<P>`, and inference falls back to the constraint, so every input stays optional | tests-ci | fixed in 3f152a1e28: `F` is a `const` type parameter, and a union of inputs keeps only the members the fixed values match; `test-build` 48459748011 (4b6594ed8b) passed. The widening is read from the symptom, not reproduced (order 6) |
| `test-run`, scenarios | 48459748144 (4b6594ed8b) | `test_integration_production_check_native_module_verification` line 253: an untouched `chair.ts` refused as "Verification source changed after it loaded" | the scenario runs under ttsx, whose `NODE_OPTIONS` preload reaches the spawned CLI; ttsx resolves the extensionless `./chair` with no format, so `loadProductionCheckModule.ts:110` hashes ttsx's compiled source while `hashFile` reads the authored bytes (inferred from the code paths, not reproduced: the test program's transform needs about 11 GB here) | tests-ci; scaffold-cli | the scenario's check processes take only their case's node options in 6c2901ad8e (`Refs #5068`, not pushed); the CLI's format-less resolution under a hook is scaffold-cli's (dossier 12:25 and 12:26 lines) |
| `test-run`, unit suites | 48447809999, 48452217814, 48455450282, 48459748144 | motions 37, 36, 37 and 37 tests in 23 files; cli 2 tests in 1 file | listed by owner below | as listed | open; config, evidence, gallery, human, archetypes, ingest, template, recovery, viewer, engine and render pass |
| `e2e` | 48440541050, 48447809894, 48452217934, 48455450256, 48459748002 | `test_sdk_motion_compose`: `a.stand#1` slip 7.6 mm over 5 mm at 1.79 s, loose 56.3 mm over 50 mm at 1.13 s (left foot), unchanged since 1a50d7719b | a composed stand's feet are not held planted (#5018) | motion-core | open |
| `website`, bake | 48440540441 (2aeeee1283) | "Gallery unchanged": 35 unexpected scene refusals, 8 motion trial refusals, talking-hands' worker failure, timeouts of shoulder-greeting, carried-off and knights | as in 48434398903, [below](#website-48434398903) | by owner below | open |
| `website`, whole job | 48455450418 (ae1f44c458) | the bake failed in 10 min 30 s (02:22:19Z to 02:32:49Z); the scene checks started at 02:32:50Z and never ended; the job's one annotation reads "The hosted runner lost communication with the server", and the job closed as failed at 03:22:51Z. Its log blob is gone (`BlobNotFound` from the jobs API, 0 bytes from `gh run view --log`), so neither step's report can be read | unknown. The annotation lists starving the runner of memory as one cause. The scene checks start one resident worker per core (`scenes.ts:259`, 4 on ubuntu-latest's 16 GB), each on V8's default heap, which rescue's worker filled to 4,043 MB in 48434398903, so four full workers would outgrow the runner. The bake runs 3 (`--jobs 3`) and finished its step. That memory was the cause is not shown, since no log survives | tests-ci | open: `website` 48459748036 (4b6594ed8b) prints the first per-take heap lines |
| `website`, scene checks | 48440540441 | 229 of 386 jobs passed in 1,650 s of the 2,100 s budget; `rescue` "Other bodies" killed its worker on the 4 GB heap again; talking-hands "Another seed" timed out at 300 s | as in 48434398903 | by owner below | open; a59c8192c5's per-take heap lines first print in the first bake of a head after 066af25daa |

`test-run` 48447809999 failures by owner (`gh run view 48447809999 --repo samchon/automovie --log-failed`):

- motion-core (18 tests in 12 files): WeaponStageBlade hanging guard (public `authoring/`, refusing in `prepareHumanArmSeedHold` per motion-combat's 11:45 dossier line), Base x3 (neutral transitions, the surface swimmer's waterline, the surface swim strokes), Intercept's staged two-hand catch, Meeting mixed rig, Reach ankle cross and strike keys, Repeat meeting stroke, Step locomote turn, Weapon strike, `prepareFitHumanLimb` continuation, `prepareMountHang` x2, Gait x2 and Touch shoulder pat. Also Reach "Exercise hand and held-prop reaches and their public input refusals", which ran out its 120 s at 154.8 s (177.6 s in 48434399194 and 142.4 s in 48455450282; it passed in 114.2 s in 48452217814).
- motion-combat (14 tests in 8 files): Firearm shot, Fencing x3, Melee x2, StageFight x3, StrikeKick, Reaction rows, Court defender and `prepareSprintStart` x2.
- motion-everyday (5 tests in 3 files): SeatedTransitions, `seatedTransitionsCrossAnkleOverKnee` and `prepareStandingExercise` x3.
- cli, new: two `renderVideoImplementation.test.ts` tests. "render progress" expects the draw host's last call `['draw-frame', 2]` when the draw stops and gets `['write-frame', 1]`; "render checkpoint resume" expects the redrawn suffix `[0, 0.25, 0.5]` and gets `0.75` as well. cli passed in 48440540451 (2aeeee1283). Of the commits since, e82a6668f1 overlaps each frame's readback and upload with the next frame's draw, and both diffs show a stop one frame behind the draw. That this commit caused it is an inference from the diffs; nobody has reproduced it. The test is scaffold-cli's and the pipeline render-perf's, routed by triage-wiki's 11:03 dossier line (#4982): `renderDrawnVideo` now draws `DRAWN_AHEAD` (2) frames ahead.

### Website 48434398903

48440540441 (2aeeee1283) repeated every count and red below. Against 48370041768 (983fa57fc1), read with `gh run view 48434398903 --repo samchon/automovie --log | grep -E "refused |timeout |worker-failure |FAIL "`:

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

Scene records tests-ci changed after 2aeeee1283, which no bake has played yet:

- 066af25daa: collect-and-shoot's `nia` shoots at the ring with `setShot` instead of an overarm `throwBall`, which no throw style lets reach the ring 19.6 degrees above the release line. shoot-around plays, and five-a-side waits on #4965, since #4915's `throwIn`, `setShot` and `twoHandCatch` are bound. The kickboxing round's Kai sways, parries, covers, checks, rolls and high-blocks with `defend` again (#4881).
- 281f2cdbd3: volleyball and the longsword duel play, since `volleyDig`, `volleySet` and `wind` are bound. Every kick (`kickBall`, `kickRight`, `kickLeft`) gives the `ball-kick` capture case's backswing, follow-through and return. penalty waits on #4965 (the keeper's dive, the sliding tackle), and ball-yard on #4935 (the pitch) and #4916 (the toss).

## Peer-diff audit of tests, tolerances, lint and workflows

Each commit from 5258aa6bcc to 2c07c34bc1 that touches a test, a tolerance, a lint rule or a workflow, read as a diff:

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
| ec56e95302, e282a8d1f0 | `config/rolldown.config.ts` drops the ttsc plugin from the ES build, and `config/package.json` the `@ttsc/unplugin` it imported | consistent: each package's `build` runs `ttsc` (type check and lint) before `rolldown`, and no package uses a ttsc transform, so no check is lost |
| 813fd80b0a | the capture record fixtures carry `fileSha256`, and the record test refuses a drawn row whose digest is missing, uppercase or 63 digits long | adds checks |
| b08276c4a0 | the pose and depth pass tests add a grown-capacity case, the viewport the pass restores and the reducer's min and max channels | adds checks |
| 417b2feaf7 | `AutoMovieMotionHumanSport.test.ts` adds the instep kick: its five beats at exact times (1e-9 s) and each documented refusal beside an admitted neighbour | adds checks |
| 281f2cdbd3 | tests-ci's own: `SceneBuildTypes.test.ts` adds the case that a fixed variant still owes its template's other required inputs; `test-run` restores and saves the ttsc plugin cache | adds a check, red in 48455450421 until 3f152a1e28 makes the typing it checks take effect; the cache step changes no step's command |
| 2c8cb6aca6 | tests-ci's own: `test-run` runs every integration scenario (#5068) | adds checks: three scenarios that ran in no workflow |
| 6c2901ad8e | tests-ci's own: the native-module scenario starts each check process with `NODE_OPTIONS` unset, so only the case's own node options reach it | consistent: the case proves Node's own load, which the runner's ttsx preload replaced; every case and assertion is unchanged |
| 3810a908e9 | deletes the six internal tests of `takeAKnee`, `kneelBriefly` and `kneelSit`; one facade test in `AutoMovieMotionHumanStandingTransitions.test.ts` runs the three public rows | consistent (#5009): every deleted assertion is in the table-driven case (cue no later than `settled`, the right knee borne on the ground, the ending, 3 s `nclose` or `kneeOff` at least 1 s after `settled` within 1e-9, no `stood` or `stood` after `kneeOff`) |
| 2c07c34bc1 | Conversation, Everyday, Expression, Face and Touch drop `assertTakeClean`/`checkTake`; the look case asserts its `gazeOn` and `settled` order and the cued look's later gaze instead | tasked removal (#5009 step 3, tests-ci's dossier line), stated in the body; the bake plays `cry`, `handToFace` and `look` in 82 scene calls, so their take verdicts stay judged; the look keeps its refusal with its range, and every event it reads is asserted to exist |

## #4994 skip census

2026-12-10 12:37, HEAD d0d9882475 (`git grep`): 10 `Skipped until #4994` sites in 5 files, unchanged since 375c3404a1. Mat 5 (supine rows) and humanCoupledSupportWalk 1 are motion-everyday's; WeaponStageBlade 2, Phases 1 and wipe 1 are motion-core's (`authoring/` and the `weapon*` kernels, per motion-combat's 11:45 dossier line). An uncommitted working-tree edit lifts the humanCoupledSupportWalk site; it counts when committed. 8e107d14fc lifted the `mountInspectorScene.test.ts` site. 0c919ed04c lifted the nine of 9378ae0087.

## #4883 vacuous-pass audit

Pattern scan of every `*.test.ts(x)` under `packages`, `gallery`, `website` and `config` (2026-12-10 03:00):

- `test.todo`, `skipIf`, `runIf`: none. `test.skip`: only the #4994 census sites.
- An early `return` inside a test: every site follows an assertion of the same condition (type narrowing) or is a `forEach` continue or a fixture's recursion.
- A loop over a filtered collection: every site collects findings asserted empty or counts its checks and asserts the count.
- A swallowing `catch {}`: `packages/engine/src/physics/AutoMovieEnginePhysics.test.ts:2929,3079,3100` treated any thrown error as the expected refusal, so a crash in `Playback.decode` passed as a refusal. motion-core's 8a4bda2657 asserts each refusal's message instead.
- Rescan at 2aeeee1283 (09:37) and 832a0078fa (11:04): no swallowing `catch`, `only`, `todo`, `skipIf` or `runIf` in any suite, and no `skip` outside the #4994 census. The audit's one finding is fixed, and the engine suite passes in `test-run` 48440540451 and 48447809999, so #4883 is resolved.
- Earlier rounds: `website/src/**/*.test.ts` and `packages/evidence/src/**/*.test.ts` read in full, no vacuous pass.

## #5009 duplicate tests

Tests whose bodies are identical once `AutoMovie<Name>.` qualifiers and whitespace are removed, in two files. motion-core's 6252543828 removed every engine copy and the meeting-timing copy, keeping each at its kernel; motion-visual's 0c3f844381 removed the hand-tool draw copies; motion-everyday's 3810a908e9 removed the standing-transitions copies, keeping each kneeling row's case once at the facade. None is open at d0d9882475.

Step 3 (suites that judge whole takes through `assertTakeClean`): motion-everyday's 2c07c34bc1 rewrote five of the twelve suites; Wardrobe, BalanceWalk, Exchange, Object, Court, Throwing and Terrain still call it at d0d9882475 (dossier line, #5009 step 3).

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

| Scene | State on 1a50d7719b (`website` 48434398903), unchanged on 2aeeee1283 (48440540441) | Owner |
| --- | --- | --- |
| talking-hands | unchanged: `Invalid array length` at `readHumanArmFrameGrid.ts:42`; its "Another seed" scene check runs out 300 s in the reads over the same grid (`motionHumanArmPlannedReads.ts:46,66`) | motion-core |
| knights | timeout at 120 s, unchanged; 48440540441's profile puts 79.2% of the last 20 s under `humanSwordThrustThrust.ts:43` (`plan`), re-entered by each pacing attempt inside each `resolveHumanPerformanceSchedule` alignment round, and 20.8% in garbage collection; its scene checks add `tor.flinch#1` on the hand that holds `swordT` and a `tor.lunge#1` sync still moving after 27 rounds | motion-core, motion-combat |
| shoulder-greeting | a timeout again on the slower runner (a 98 s refusal in 48370041768); 48440540441's profile puts 81.6% of the last 20 s in `optimiseHumanArmTrajectoryStretch.ts:74` (`solve`, mostly KKT factorization in `prepareKktFactor.ts`), reached from the touch's `Reach.arm`; the scene checks show the same `a.touch#1` refusal | motion-core |
| carried-off | a timeout again on the slower runner (a 103 s refusal in 48370041768); 48440540441's profile puts 86.2% of the last 20 s in the same stretch `solve`; the scene checks show the same `fir.comfort#1` refusal | motion-core |

The bake reports authored refusals, unexpected refusals, worker failures and timeouts apart (f26b50e447), prints a thrown non-`Error` value with its type, and profiles a take that overruns its budget (`bakeTakeProfile.ts`, also in the scene checks since 41cec07b9c).

## Campaign-only CI (remove before merging PR #5016)

| Where | What | Why |
| --- | --- | --- |
| `cancel-in-progress` of `build`, `e2e`, `test-build`, `test-run`, `website` | `&& github.head_ref != 'campaign/performance'` (lines tagged `campaign-only`) | many workers push every few minutes; cancelled runs never finished |
| `.github/workflows/campaign-capture.yml` | every case's verdicts on the default heap, the round's software-drawn batch, and the rest animals, seats and entity archetypes (c1445bd7a1); artifacts `capture-logs` and `capture-media` | #4861, #4991, #5028 and the visual review of exercise, dance and mat |
| `.github/workflows/campaign-cli-startup.yml` | the installed CLI's cold and warm `--version`, `--help`, `create` at merge base and head; capture, render and dev-preview wall time and the SDK builds `automovie test` loads in a generated production; then `create --workspace`, `add`, a member build, `inspect`, `review` and `check --json` with each exit status and wall time (f378eeca14); artifact `cli-startup` | #5019, #5026, #4982's host side and the CLI end to end |

`website.yml`'s `Unit tests` step stays (#4883). #5033 tracks the removal; every marker names it.

## Open items from the hardcoding audit

- `gallery/src/motions/package/MotionInventory.ts` binds 68 internals of `packages/motions/src/internal/**` by relative path, so the gallery shows calls a production cannot make (#4882). Each owner publishes the act; tests-ci moves the binding to the public name in the round it lands. cdf7d7d999 moved the 34 strikes, `perturb`, and `Firearm.draw` and `holster` (gallery acts `draw` and `holster`) to their public rows, and named `frontStance` as a public `martialArt` kind. 066af25daa bound `throwIn`, `setShot` and `twoHandCatch`; 281f2cdbd3 bound `kickBall`, `kickRight`, `kickLeft`, `volleyDig`, `volleySet` and `wind`. `pitch` and `tennisForehandReturn` stay missing: no public template takes their lexicon rows (the dossier's 10:30 line to motion-combat). motion-everyday's uncommitted `touch/AutoMovieMotionHumanSocial.ts` and new `AutoMovieMotionHumanTouch` members cover 25 of the 68: the ten `humanSocial*` acts, twelve of the thirteen `mutuals` (all but `assistedTransfer`) and the three touch emblems. When they land, `IPublicNamesComplete` fails `test-build` until `PUBLIC_NAMES` names them, so tests-ci names and rebinds them in that round, leaving 43.
- `gallery/src/checks/check{VehicleScenes,Tourists,FarewellScene,EverydayScenes}.ts` read motions internals (`collider-audit` tangle and partner contact, `HUMAN_FOOT_BEARING`, seated `point`); they need public audit readers from motion-core (and motion-everyday's seated `point`), requested in the dossier on 2026-12-10.
- `gallery/src/playground/data/playgroundActionParams.ts` injects the cast `sex` for `athletics`/`sprintStart` until motion-combat reads the stratum from the body.
- #5068: no CI workflow ran the three older scenarios under `test/src/integration/` (`motion-take`, `production-check`, `prop-exchange`); `test-build` only type-checks them, and bd14446dfc's `test-run` step ran only #5064's scenario. 2c8cb6aca6 runs all four in one `test-run` step without `--include`; its first run, 48459748144, passed three and found production-check's runner leak (above). #5068's other acceptance item, the CI table in `.agents/skills/development/testing/running.md`, is a skill change, which `prompting/SKILL.md` leaves to the user's explicit order; tests-ci proposes it in its report.
- `.github/workflows/evidence.txt`: the evidence workflow is switched off by its extension since #4331/#4651; re-enabling it is the user's scope decision.
