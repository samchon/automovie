# CI red inventory

Owner: `tests-ci`. Each red check on PR #5016, its cause, its owner and its verification state. Rewrite the current round on every CI round; delete a row once a green run on a surviving head confirms it. [handover.md](handover.md) holds finished work, decisions and open issues.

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

Type and `@ttsc/lint` errors: CI `build` compiles every package, and `test-build`'s step `Type-check the test program` checks the test program, which spans the packages' tests, `gallery/` and `test/`. Read them with `gh run view <run> --repo samchon/automovie --log-failed | grep "error"`. On the 64 GB machine the one shared `pnpm test:types:watch` (root `type.watch.log`, started by tests-ci at 14:43 KST on 2026-12-10 under the user's 14:36 answer) also checks the test program locally; CI stays the final check.

## Round 14 (2026-12-10 17:21 KST, head 746af2276d)

746af2276d (17:09, pushed before 17:20) carries tests-ci's b597104ece, d53204737e, d72bf1e541, 593292dc25 and 038f45a667, and motion-core's 71cc0b453f and 8fc0d81bf0. At 17:26 `test-run` 48502173603 was running, and `campaign-capture` 48502173580 was pending.

| Check | Run | Failure | Cause | Owner | State |
| --- | --- | --- | --- | --- | --- |
| `test-build` "Type-check the test program" | 48502173517 | `gallery/src/motions/package/MotionInventory.test.ts:13` TS2739: `IPublicNamesComplete` misses `AutoMovieMotionHumanGymnastics` and `AutoMovieMotionHumanRitual` | the two public namespaces landed (9e0173e49a among them) before the gallery binds them | tests-ci | bound in tests-ci's uncommitted gallery work (Gymnastics `handstand`, Ritual `signOfCross` and `genuflect`), which goes in the next push with its peers' landing commits |
| `test-build`, as above | 48502173517 | `packages/archetypes/src/internal/quadruped-placement/emitApplyQuadrupedCarrierPose.test.ts:38`, `:60` TS2322 and `:40`, `:61` TS18048 (`frame` possibly undefined) | a committed quadruped-placement type change the test does not follow | motion-visual | 512ae0ebec (17:23, unpushed, unverified) maps the optional rest frames |
| `test-build`; `website` "Type check" and "Scene checks"; `build` "Run pnpm run build"; `campaign-cli-startup` "Build head"; `e2e` "Install and build a production" | 48502173517, 48502173502, 48502173667, 48502173549, 48502173469 | `exercise/AutoMovieMotionHumanWorkout.ts:241` TS2322, `internal/coupled-choreography/prepareSupportWalk.ts:92` TS2339 and `:48` TS12028 | as in rounds 12 and 13 | motion-everyday | both files are modified in motion-everyday's uncommitted tree; none of the three errors is in the shared watch's passes. `campaign-cli-startup` stopped at "Build head", so 038f45a667's three checks did not run |

## Round 13 (2026-12-10 16:45 KST, head 8f263bb624)

8f263bb624 (pushed 15:11:30 KST; still the pushed head at 16:45, with 79 local commits after it). No workflow passed. `campaign-capture` 48471870053 (9088fc796e) was still running at 16:45; 48485366803 was pending.

| Check | Run | Failure | Cause | Owner | State |
| --- | --- | --- | --- | --- | --- |
| `build`, `e2e` "Install and build a production", `campaign-cli-startup` "Build head" | 48485366812, 48485366754, 48485366728 | `packages/cli/src/internal/render/openRenderCheckpoint.ts:60:9` TS13039 `[promise/prefer-catch]` | 0137712496's `opening?.then(close, () => undefined)` | scaffold-cli | af347300b9 (unpushed, unverified) rewrites it; the next `build` checks it |
| `test-run` | 48485366953 | "Run the unit suites" ran and failed: cli passed 391 of 391, while motions, archetypes and gallery failed. Only "Run the integration scenarios" stopped, at ttsx's root check on the same lint error (log 06:34:35Z) | the lint error, as above, for the integration scenarios. The unit failures are each package's | scaffold-cli for the lint error | as above |
| `test-build`, `website` "Type check" and "Scene checks" | 48485366750, 48485366680 | round 12's three motions errors: `exercise/AutoMovieMotionHumanWorkout.ts:241` TS2322, `internal/coupled-choreography/prepareSupportWalk.ts:92` TS2339, `HUMAN_STYLE_MANNER.ts:112` TS2344 | as in round 12 | motion-everyday (the first two), motion-core (the third) | `HUMAN_STYLE_MANNER` is fixed in 8fc0d81bf0 (16:20, unpushed). The other two are absent from the shared watch's 16:23:55 pass, so the working tree no longer has them; no commit since 8f263bb624 touches either file |

The shared watch's 16:23:55 pass over the working tree reported three errors in the test program and the motions program. Each file is uncommitted work of its owner, who reads the watch:

- motion-combat: `internal/ball-sport/header/planHeader.ts:121` TS2322, `internal/baseball/prepareBaseballPosition.ts:111` TS2322 and `src/executable/cases/baseballCases.ts:148` TS2678;
- motion-visual: `internal/bird-geometry/createBird.test.ts:63` TS18047.

## Round 12 (2026-12-10 14:46 KST, heads 2997f68d93 and 9088fc796e)

2997f68d93 (the inventory only; created 03:54Z): `build` 48467885931, `test-build` 48467885814 and `campaign-cli-startup` 48467885796 passed; `campaign-capture` 48467885889 was cancelled while pending. `e2e` 48467885791 failed only #5018 (its production's `pnpm test --include test_sdk_` step). `test-run` 48467885834 failed only unit suites: motions 37 tests in 23 files and cli's two `renderVideoImplementation.test.ts` tests; every other package and the gallery passed. `website` 48467885836: the bake failed ("Gallery unchanged": 36 unexpected scene refusals, 9 motion trial refusals, talking-hands' worker failure, timeouts of shoot-around, shoulder-greeting, carried-off and knights) and the scene checks failed (230 of 395 jobs in 1,846 s; `rescue` "Other bodies" killed its worker with `Reached heap limit`, talking-hands "Another seed" timed out at 300 s).

9088fc796e (motion-core's, motion-combat's, motion-everyday's, motion-visual's, render-perf's and scaffold-cli's commits from the other machine; created 04:25Z): `build` 48471870056, `test-build` 48471870058, `e2e` 48471870281, `campaign-cli-startup` 48471870037 and `website` 48471870057 failed on the same motions type errors (below), so no bake ran; `test-run` 48471870048 failed unit suites; `campaign-capture` 48471870053 runs.

Confirmed on these heads:

- cli passes 387 of 387 in 48471870048: the two `renderVideoImplementation.test.ts` tests of 48465049812 and 48467885834 (#4982) pass.
- The engine passes 10,377 of 10,377 and render 1,666 of 1,666 in 48471870048 (#4883).
- The per-take heap lines of 48459748036 and 48467885836 show no heap carried from take to take. In 48467885836 one bake worker's heap after each of its takes ranged from 581 MB to 2,649 MB and fell back after each peak (2,436 MB after rescue, 719 MB three takes later). Only `rescue` reaches V8's limit: its "Other bodies" scene-check take holds about 4 GB live after collection, while its bake take finished at 2,436 MB. The bound is in [handover.md](handover.md#decisions).

| Check | Run | Failure | Cause | Owner | State |
| --- | --- | --- | --- | --- | --- |
| `build`, `test-build`, `e2e`, `website` type check, `campaign-cli-startup` "Build head" | 48471870056, 48471870058, 48471870281, 48471870057, 48471870037 | `exercise/AutoMovieMotionHumanWorkout.ts:241` TS2322 (`IDance` to `Figure`); `internal/coupled-choreography/prepareSupportWalk.ts:48` TS12028 (two public identities) and `:92` TS2339 (`to` on `IPhase`) | motion-everyday's uncommitted dance and support-walk work against committed readers | motion-everyday | sent 14:34 KST |
| same | same | `internal/ball-delivery/prepareHeldThrow.ts:44` TS12028 (`IHeldThrow` beside the function) | motion-combat's throw split | motion-combat | sent 14:34 KST |
| same | same | `HUMAN_STYLE_MANNER.ts:112` TS2344 | the style table lacks `throwObject: []` after motion-combat's 9011e81a70 dropped `manner` | motion-core | sent 14:34 KST (motion-combat's 14:24 line) |
| `test-build` | 48471870058 | `MotionInventory.test.ts:13` TS2741: `PUBLIC_NAMES` lacks `AutoMovieMotionHumanRitual` (457d95c866), and behind it `Carrying.turn` (f0c04feb23), `FingerActs.regrasp` (eb928ab4c8), `Mat.sunSalutation`, `Sport.forehand` and `Throwing.pass`, which TS2741 does not list after the first owner | the gallery names a template the round it lands | tests-ci | fixed in the tree (this round's gallery commit) |
| `test-build` | 48471870058 | archetypes, 18 files; `emitApplyQuadrupedCarrierPose.test.ts`, 6 errors | motion-visual's W4 (210cce67d8) | motion-visual | sent 14:34 KST |
| `test-build` | 48471870058 | `body/AutoMovieMotionHumanBody.test.ts:96` and `:98` (duplicate import); `prepareHumanGuardStep.test.ts:52` TS18047 | motion-core's tree | motion-core | sent 14:34 KST |
| `test-run`, unit suites | 48467885834, 48471870048 | motions 37 tests in 23 files, then 50 tests in 33 files; archetypes 24 tests in 18 files; gallery 1 (`playgroundVehicleTrajectory.test.ts`, the horse's swing fold) | listed by owner below | as listed | open |
| `e2e` | 48447809894 to 48467885791 | `test_sdk_motion_compose`: `a.stand#1` slip 7.6 mm over 5 mm at 1.79 s, loose 56.3 mm over 50 mm at 1.13 s (left foot), unchanged since 1a50d7719b | a composed stand's feet are not held planted (#5018) | motion-core | open |
| `website`, bake | 48467885836 (2997f68d93) | 36 unexpected scene refusals, 9 motion trial refusals; talking-hands `Invalid array length`; timeouts of shoot-around (new: 22% garbage collection and the arm stretch's KKT factorization, `prepareKktFactor.ts:431`, `:188`, `:275`), shoulder-greeting, carried-off and knights | as in [Website 48467885836](#website-48467885836); shoot-around joins shoulder-greeting and carried-off in the stretch `solve` | by owner in that section; shoot-around motion-core | open |
| `website`, scene checks | 48467885836 | `rescue` "Other bodies" `Reached heap limit` (SIGABRT, 108 s into the take); talking-hands "Another seed" 300 s | rescue's take holds about 4 GB live (motion-core); talking-hands as above | motion-core; tests-ci bounds each worker's old space by its lane's share of the free memory (this round's website commit), so the take fails in its own lane | open |

`test-run` 48471870048 failures by owner (`gh run view 48471870048 --repo samchon/automovie --log-failed`):

- motion-core: Reach ankle cross and strike, Step locomote turn, WeaponStageBlade hanging guard, Gait walk in place, Touch shoulder pat, `prepareFitHumanLimb` continuation, `prepareMountHang` x2, `prepareHumanWalkFootTracks`, `prepareAuthoredHumanTrunkCrouch` (knee depth), `prepareSurfaceSwim` "ends every surface stroke immersed" (b309446494's own case: `count: 3` refused, feasible 1 to 1, at `prepareSurfaceStroke.ts:38`), `weaponStrike` extension record, `AutoMovieMotionEntityVerdicts`.
- motion-combat: Firearm shot, Fencing x3, Melee x2, StageFight x3, Court defender, Sport "sizes the drive off the set", `prepareSprintStart` x2.
- motion-everyday: Ritual x2, SeatedTransitions, Workout wall sit, FingerActs regrasp, Social mutual roles, rest's clasped hands, `seatedTransitionsCrossAnkleOverKnee`, `prepareStandingExercise` (jumping jack), `humanCoupledSupportWalk`.
- motion-visual: `prepareLeggedImprint` (suite), Legged dog sit; archetypes' 24 (quadruped marks, equine and canine layers, rest plans, rig deltas, `rideQuadruped`); the gallery's horse ride.

### Website 48467885836

The latest complete bake and scene checks: 2997f68d93's (9088fc796e's 48471870057 stopped at the type check). Read the reasons with `gh run view 48467885836 --repo samchon/automovie --log | grep -E "refused |timeout |worker-failure |FAIL "`. The bake counts 36 unexpected scene refusals and 9 unexpected trial refusals (`aerialJump`, `crouchWalk`, `bicycleCrunch`, `lyingLegRaise`, `russianTwist`, `birdDog`, `dodge`, `racket`, `volleySet`); `land`, `treadWater`, `floating`, `rise` and `shift` are listed refused with no reason line and are not among them. Against 48434398903 (1a50d7719b):

- kickboxing-round refuses `blu.defend#2`, whose defence starts 95 ms before its action opens, instead of `blu.jab`'s cut window; with other bodies `red.jab#1`'s lean leaves the left wrist 0.130 m beyond the arm.
- boxing-counters refuses `ana.jab#1`: no elbow placement lays the left hand on its key goal. Its "Other bodies" take still refuses `bea.defend#2`, 505 ms before its action opens.
- stage-brawl's `ned.touch#1` goal lies 613 mm from a 597 mm arm (16 mm past it before).
- The scenes 066af25daa and 281f2cdbd3 restored: shoot-around times out at 120 s (22% garbage collection and the arm stretch's KKT factorization, `prepareKktFactor.ts:431`, `:188`, `:275`), and its scene checks refuse `fen.stageCatch#1` (partner, duration) and `fen.setShot#1` (cut); volleyball refuses `v2.volleySet#1`, no right-arm path keeping the hand on its site with the arm clear (the body's `leftLittleProximal` 7.4 mm inside the arm's `rightRingProximal` at 1.250 s), and the `volleySet` trial refuses alike; the longsword duel refuses `red.lunge#1`, its right wrist 0.598 m from the shoulder against the arm's 0.597 m.
- `rescue` "Other bodies" aborts its scene-check worker with `Reached heap limit` 108 s into the take; the heap lines put it on the take itself (round 12).

Every red by owner. Where a template's owner has routed the cause to a primitive, the red stands under the primitive's owner, with the routing line named:

- motion-core: worker failure talking-hands (`Invalid array length`; "Another seed" times out at 300 s; the scene and novice checks refuse); timeouts knights, shoulder-greeting, carried-off and shoot-around; rescue's heap; refusals sabre-bout `red.enGarde`, stage-brawl `ned.touch` (the "Other bodies" lean; the novice path turns too sharply at 0.819 s), picnic `max.handToFace`, farewell `uli.shoulderPat`, load-the-washer `resident.operate` (`resident.loadLaundry#1`'s target with other bodies), wine-toast `val.fistBump#2` (`yeo.fistBump#1` with other bodies), parade `s1.rest` (`s3.rest#1` with other bodies), upper-hammer `pat.useTool`, victory-lap-low-five `w3.firmPress`, firing-range `f1.fire` (`f1.touch#1`'s lean with other bodies), range-counter `eve.fire`, sword-drill `ari.fencingCut`, goodnight `kid.flickOff`, lifts-and-carries `hux.bearing`, stairs-and-ladder `fin.stepOver`, volleyball `v2.volleySet` and the longsword duel's `red.lunge` (the lunge's travel is `Weapon.stageBlade`'s, motion-combat's 14:55 message); the arm penetrations of stage-slap `vic.backhand`, chokehold `xia.poke` and scuffle `zak.hairPull` (the arm planner's clearance, motion-combat's 12:40 dossier note); the arm starting inside the hips proxy in left-luggage `att.wipe`, drop-test `photographer.victorySign`, victory-lap `w2.thumbsUp` and upper-bench-break "Other bodies" `lee.wipe` (the arm planner's start, motion-everyday's 12:24 note); trials `crouchWalk`, `dodge` (0.3 m against a feasible 0.180 m, #4941's `Guard.prepareStep`) and `volleySet`. Scene checks only: fall-and-rise's held palm 18.4 mm off the hip (17.4 mm with other bodies); reload-drill "Other bodies" `fil.touch#1`; shoulder-greeting `b.handshake#1` (no shared turn), `a.touch#1` and `b.touch#1`; carried-off `fir.comfort#1`; knights "Another seed" `tor.lunge#1` sync; `flinch` (`internal/human-reaction`) in knights "Other bodies" `tor.flinch#1` (needs the hand that holds `swordT`) and carried-off "Other bodies" `gst.borne#1` (no cut window), per motion-combat's 12:40 note.
- motion-combat: martial-forms `k1.workout#1` (fixed in motion-combat's tree, 12:40 note); kickboxing-round `blu.defend#2` and `red.jab#1`; boxing-counters `ana.jab#1` and `bea.defend#2`; sparring `blue.defend#2`; boxing-class `m2.leadHook` elbow; knife-drill `cal.fencingCut` 28 mm; low-table-scramble `ath.aerialJump` vertical push (`ath.scramble#1`'s stances with other bodies); swimming `ula.floating` entered standing; trials `aerialJump` and `racket` (`readyPosition` has no law). The `racket` trial copied the first scene call of `racket`, a solo position. At motion-combat's 17:06 request, tests-ci's uncommitted gallery change calls the solo positions by their own lexicon names, filed as 4862. No scene calls `racket` then, so the bake makes no `racket` job. Scene checks only: shoot-around's `fen.stageCatch#1` and `fen.setShot#1`.
- motion-everyday: stance misses (gym-floor `di.hangingKneeRaise` 62.7 mm and `ed.supportedKneeRaise#1` with other bodies, core-class `ha.birdDog` 99.0 mm and `io.russianTwist#1` with other bodies, mat-work `quin.bicycleCrunch` 28.1 mm and `pam.lyingLegRaise#1` with other bodies); ride-out `rid.sitCarried` (the left foot 6.5 mm into the stirrup); stuck-sled `ath.pushPull` (#4896); trials `bicycleCrunch`, `lyingLegRaise`, `russianTwist` and `birdDog`. Scene checks only: floor-circuit "Other bodies" `ana.pushUp#1` (reverted in motion-everyday's tree, 12:24 note); rescue's novice `res.walk#1` finds the right foot bearing nothing after `kneelBriefly`.

Scene records tests-ci changed that no bake has played yet (each refusal there is the template owner's bake red):

- This round's gallery commit binds the templates of the TS2741 above. sorting-recycling's two throws, ball-yard's throw and toss and at-bat's pitch play `throwObject` (overarm, or `style: "toss"`); tennis-rally's return plays `forehand` with `recovery: 0.4`, the Sport test's value; changing-a-mug-grip's two shifts play the public `regrasp` over the scene's 0.6 s; workshop drops the porter's mimed toss of nothing, which no template plays and its summary does not tell; swim-strokes drops its six mid-pool `waterEntry` calls, since b309446494 ends a surface stroke immersed. The marks of sorting-recycling, workshop (#4916), ball-yard (#4935) and swim-strokes (#4919) lift; tennis-rally keeps #4933 (`bend`) and at-bat #4935 (the batter, catcher and fielder).
- sled-and-carry pushes stuck-sled's `createSled` with `pushPull` (`way: "push"`, `load: "heavy"`), stood 0.35 m ahead of its pusher as stuck-sled stands it; `sledPush` and the #4944 mark go (motion-everyday's 14:58 request).
- The relay binds `AutoMovieMotionHumanSport.relayPass` (hand rows `relayIncoming` and `relayOutgoing`), and each outgoing runner holds the palm at `{ x: -0.25, y: -0.05, z: -0.35 }` in the root frame, the point the relay test admits on m-average; it lands with motion-combat's #4932 commit, which lifts the mark.
- The catcher's crouch and the grounder bind `AutoMovieMotionHumanSport.baseball` (hand rows `catcherCrouch` and `fieldGrounder`), and each catcher presents the glove at `CATCHER_GLOVE`, `{ x: 0.1, y: -0.3, z: 0.55 }` in the root frame, the point the baseball test admits on m-average (at-bat's `cat`, court-drills' `sol`); motion-combat's #4935 commit lifts their entries, and at-bat keeps #4935 for the stance and the hit.
- van-and-pickup plays (#4959) on motion-visual's car grips and rear doors (uncommitted): `operate` on `cargoRightDoorHandle` and `cargoLeftDoorHandle` (60 degrees), `tailgateGrip` (the tailgate's travel) and `bonnetGrip` (the bonnet's travel), a briefcase onto `cargo` and a toolbox onto the lowered tailgate. Stances come from the cars' own affordance frames.
- saloon-gunfight plays `Reaction.knockdown` synced to a revolver's `fire` `break`. diving plays `salto` with twists and `dive` from a starting platform (`AutoMovieArchetypePoolEdge`). The knights wear fitted helmets and cuirasses (#5048). gymnastics-floor's g3 plays `frontSalto` and `backSalto` with `land`, and five-a-side plays one ball through `throwIn` with `flightDuration` and `header`. vault-hall holds `handstand` 0.5 s. `TAKE_OFF` (Ferreira et al. 2023) times the box jump, low-table-scramble's and the workout's aerial jumps.

## Peer-diff audit of tests, tolerances, lint and workflows

Each commit from 5258aa6bcc to 512ae0ebec (17:23) that touches a test, a tolerance, a lint rule or a workflow, read as a diff. tests-ci's own commits are not audited here:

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
| 65e7d3bd3a, 5a9aa0f102, 9158d8ac53, f6adc10a9d, efaa72db72, 048c7d7a67, 9e9668fa00, 6ee83dbbd5, b861043771 | messages, tips about their own hinges, torso-only mail, split grappling rows, new cases | consistent: same tolerances, each change follows its source change and is stated in its body |
| 50d6c2caf6 | `AutoMovieMotionHumanThrowing.test.ts`: each style's nominal release second and elevation replaced by the plan's own `release` cue and reported tilt | weakening: an expectation read from the result passes a runaway or wrong-skill draw (`contracts/development/testing.md#independent-expectations`), and the body does not call it one. Its restoration, motion-combat's 2b9b6b8d24 (each style's time and angle bounded by the delivery rows' stated skill ranges), exists only on the lost branch `backup/performance-local-0436`; HEAD keeps the weakened test (sent to motion-combat 14:34 KST) |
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
| 2556bd686b | BalanceWalk's beam crossing and Exchange's declined handshake drop `assertTakeClean` | tasked removal (#5009 step 3), stated in the body; BalanceWalk's scenario 2 still says "The whole take passes the audit." (motion-everyday removes it, per the body) |
| 2d4f7ad43c | Base (swim periods), Intercept (give), Repeat (meeting stroke), Reach (wind-up key) and Gait (arrival) expect the plan's own drawn values (`swim.crawl.period`, `catch.giveTime`) or a re-read datum | Base and Intercept: weakening of the 50d6c2caf6 kind, an expectation read from the plan's own draw, not stated as one. No suite bounds the draws against their ranges; sent at 14:49 KST to a motion-core thread since replaced, then resent to `4e8b1d3a` at 16:58 with the band to assert (dossier line of 16:58); Reach finds the key by its second and Gait compares the pelvis with `to` after c26e858d7f's pelvis stop, which follow their source changes |
| cd6a833c48 | the four physical-playback suites keep each case once (#5009 step 1) | consistent, read at 17:19: the ownership cases and the breaks cases each run once over both readers (`describe.each` over the sample and completed readers, and over the completed and live readers); the live-append case stays at the sample reader's suite |
| e72cf66477 | drops the population runtime's case for an absent `instanceSets`, which e5044161e3 makes required | consistent: the input no longer type-checks and no producer writes it, stated in the body (#5022) |
| 22448c90a7, 74d074e70a | the throwing-circle span measured once per angle (3 mm unchanged); the stairs case reads its flight from `standFootprints` | consistent |
| 015a1b6a35 | Throwing: the release second and launch tilt are bounded by each style's stated time, angle and skill ranges; the cue and reported-tilt equalities stay; `assertTakeClean` gives way to the stride's planned plants and grip window | consistent; the `assertTakeClean` removal is #5009 step 3, stated in the body |
| 06ee9a147e | `prepareEnteredBase`: the "keeps held hands when custody is not asked" case goes with the option; the test asserts the held hand undriven and the free hand driven | consistent: a contract change stated in the body (F1) |
| 18786380ec | the articulated refusals' message regexes become exact parses of the quantity, value and declared interval | consistent, stricter |
| 00903f483c | lifts four #4994 skips; a knee-depth crouch now asserts both feet planted inside the window instead of no contacts | consistent (#4997 behaviour) |
| 902438c6c2 | the tail's rest and carriage checks run over each of the three caudal links; a forked tail is refused | consistent, extended |
| 1b3574dbf6 | `weaponStrike`: one record per limb, reached and unstopped, instead of a record on every capsule | consistent: `weaponOffer` attaches one record, stated in the body |
| e1e182c68f | the reinstall case splits into `create . --force` and `add shorts/demo --force`, each asserting the README head and package name | consistent |
| eadded62de | the "no declared prototypes" case goes with the optional table (`prototypes` is now required) | consistent: contract change stated (#5036 step 3) |
| eaa020c59a | the legacy two-endpoint loft interval and link-cycle classifier cases go with those forms; the one classifier's events are asserted | consistent (convention: no legacy form) |
| ac628821db | a no-environment beauty pass asserts unit exposure and no shadow map; the host-VSM refusal case becomes a pass | consistent: the commit's contract change |
| febfa087eb, 1709d394e9 | renames of "legacy" fixtures; count messages in number agreement | consistent |
| 43f6e38230 | the flower pairing test drives `vegetationPose` on the lowered stock flower and pins the stem's travel to the beam law's tip slope, base held, tip downwind; the pose test's orchard turns each hinge a quarter about +Z, asserting the same anchors, tips and travels | consistent, stricter (the branch reads along +X, stated in the body) |
| 512ae0ebec | `emitApplyQuadrupedCarrierPose.test.ts` maps the optional rest frames, leaving an absent frame absent | consistent: a type adaptation; every lift and head move asserted before is asserted on each laid frame |
| ea5f5e1a0d, e7d77aa55a, f3b2395f19 | each deleted test goes with its deleted source (timeline-only entry points, the legacy workout law, the dead elbow-pole and placed-wrist helpers) | consistent |
| e9970db07c, 71cc0b453f, c509ad904a, f80ae2ab84, ca164c8476, 094f91519c, 358e30561b, 9e0173e49a, 8c72e4e63f, af3dcd2966, 3b13254387, 057a3aff3c, 61719662c0, 6c340319a7, a81a6658f7, ed919851c9, a314829f52, 4cf90d527b, 470199a7bf, 442398d932, e93f1c2097, 890c37943f, 1c8c3b71f9, ffe08400d6, 1ad296c2e4, 2be5ded00a, 4f4c67ecda, 0137712496, ab9247ee83, 6dccd70025, a6082a02ec | add tests or bounds, or change them with their source; no removed assertion, skip, timeout or widened bound (screened from each diff's removed lines, 17:19) | consistent |

## #4994 skip census

2026-12-10 16:59, working tree (Grep): 5 `Skipped until #4994` sites in 1 file, `AutoMovieMotionHumanMat.test.ts`'s supine rows (motion-everyday's test, on motion-core's `Terrain.support` cause). Earlier lifts:
- motion-core's 00903f483c (unpushed, unverified) lifted WeaponStageBlade 2, Phases 1 and wipe 1.
- e3389bffd0 lifted the humanCoupledSupportWalk site with a 600 s timeout (`humanCoupledSupportWalk.test.ts:153`). The test failed in `test-run` 48471870048 (motion-everyday's), and motion-everyday's round times the suite against that limit.
- 8e107d14fc lifted the `mountInspectorScene.test.ts` site, and 0c919ed04c the nine of 9378ae0087.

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

Step 3 (suites that judge whole takes through `assertTakeClean`): motion-everyday's 2c07c34bc1 and 2556bd686b rewrote seven of the twelve suites; Wardrobe, Object, Court, Throwing and Terrain still called it at 05bfaf74cf (dossier line, #5009 step 3). At 17:13 the working tree (Grep) has Court and Throwing off it, and only `AutoMovieMotionHumanWardrobe.test.ts`, `AutoMovieMotionHumanObject.test.ts` and `AutoMovieMotionHumanTerrain.test.ts` still call it. `assertTakeClean` stays until the last of them goes.

Near-duplicates (same title, at least 60% shared lines): motion-core's cd6a833c48 keeps each physical-playback case once (`prepareCompletedPhysicalOwnership`, `prepareSamplePhysicalOwnership`, `prepareCompletedPhysicalPlaybackBreaks`, `prepareLivePhysicalPlaybackBreaks`); it is verified when `test-run` passes the engine on a head that carries it (48471870048 passes 10,377 of 10,377 on 9088fc796e, which does). 6252543828 removed `triangleRegionSelection.test.ts`.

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

| Scene | State in `website` 48467885836 (2997f68d93), the latest complete bake | Owner |
| --- | --- | --- |
| talking-hands | unchanged since 983fa57fc1: `Invalid array length` at `readHumanArmFrameGrid.ts:42`; its "Another seed" scene check runs out 300 s in the reads over the same grid (`motionHumanArmPlannedReads.ts:46,66`) | motion-core |
| knights | timeout at 120 s; 48440540441's profile put 79.2% of the last 20 s under `humanSwordThrustThrust.ts:43` (`plan`), re-entered by each pacing attempt inside each `resolveHumanPerformanceSchedule` alignment round, and 20.8% in garbage collection; its scene checks add `tor.flinch#1` on the hand that holds `swordT` and a `tor.lunge#1` sync still moving | motion-core (motion-combat's 12:53 note puts the replanning in `Weapon.stageBlade` or `preparePaceHumanMotion`) |
| shoulder-greeting | timeout at 120 s; 48440540441's profile put 81.6% of the last 20 s in `optimiseHumanArmTrajectoryStretch.ts:74` (`solve`, mostly KKT factorization in `prepareKktFactor.ts`), reached from the touch's `Reach.arm`; the scene checks refuse `a.touch#1`, `b.touch#1` and `b.handshake#1` | motion-core |
| carried-off | timeout at 135 s; 48440540441's profile put 86.2% of the last 20 s in the same stretch `solve`; the scene checks refuse `fir.comfort#1` and `gst.borne#1` | motion-core |
| shoot-around | timeout at 120 s, 22% garbage collection and the same stretch's KKT factorization (`prepareKktFactor.ts:431`, `:188`, `:275`) | motion-core |
| rescue | "Other bodies" aborts its scene-check worker at V8's heap limit, the take holding about 4 GB live (round 12) | motion-core |

The bake reports authored refusals, unexpected refusals, worker failures and timeouts apart (f26b50e447), prints a thrown non-`Error` value with its type, and profiles a take that overruns its budget (`bakeTakeProfile.ts`, also in the scene checks since 41cec07b9c).

## Campaign-only CI (remove before merging PR #5016)

| Where | What | Why |
| --- | --- | --- |
| `cancel-in-progress` of `build`, `e2e`, `test-build`, `test-run`, `website` | `&& github.head_ref != 'campaign/performance'` (lines tagged `campaign-only`) | many workers push every few minutes; cancelled runs never finished |
| `.github/workflows/campaign-capture.yml` | every case's verdicts on the default heap, the round's software-drawn batch, and the rest animals, seats and entity archetypes (c1445bd7a1); artifacts `capture-logs` and `capture-media` | #4861, #4991, #5028 and the visual review of exercise, dance and mat |
| `.github/workflows/campaign-cli-startup.yml` | the installed CLI's cold and warm `--version`, `--help`, `create` at merge base and head; capture, the scene render and the transparent render (`--background transparent`, its report kept as `render-transparent-report.json`), the step failing unless the scene render publishes `film.mp4` and the transparent render `film.mov` with a `layer` (render-perf's 14:19 request, #4982); dev-preview wall time and the SDK builds `automovie test` loads in a generated production; then `create --workspace`, `add`, a member build, `inspect`, `review` and `check --json` with each exit status and wall time (f378eeca14); last, two checks that fail the job: head's installed `--version`, `--help` and `create` under `NODE_DEBUG=module,esm` name no engine module (#5019), and each published ES entry of the public packages, installed from head's archives, exports its sibling CommonJS build's names (#5069) (scaffold-cli's 14:48 requests); artifact `cli-startup` | #5019, #5026, #5069, #4982 and the CLI end to end |

`website.yml`'s `Unit tests` step stays (#4883). #5033 tracks the removal; every marker names it.

## Open items from the hardcoding audit

- `gallery/src/motions/package/MotionInventory.ts` binds internals of `packages/motions/src/internal/**` by relative path, so the gallery shows calls a production cannot make (#4882). Each owner publishes the act; tests-ci moves the binding to the public name in the round it lands. 68 at the audit; cdf7d7d999 moved the strikes, `perturb`, the firearm draw and holster and `frontStance` to public names; d53204737e bound the Social owner's twelve templates and the three Touch emblems (25 imports); this round's gallery commit binds `regrasp` to `AutoMovieMotionHumanFingerActs.regrasp` and `carryHang` to `AutoMovieMotionHumanCarrying.carryHang`. 41 remain in the tree (2026-12-10 16:52): `pour`; the six apparel partner acts (`bindPartner`, `coatPartner`, `dressPartner`, `presentHand`, `slipRing`, `tipHat`); `HUMAN_STANCE_THINKING`; `checkWatch` and `prepareRubEyes`; `logRoll` and `turnOver`; `HumanAidWalk`; the assisted transfers (`assistedTransferMutual`, `prepareAssistedTransferRole`, `humanCarriedBorne`, `humanCarriedBearing`, `HumanHoldHandles`); `HumanBikeTransfer`; door traversal (`prepareMobilityPlan`, `humanTravelLeafOpenDoor`); `HumanStageProp`; the 18 gesture emblem presets; `prepareSurfaceSwim`. The throw, pitch, toss and tennis return no longer import anything: this round binds them to `throwObject` and `forehand`.
- `gallery/src/checks/check{VehicleScenes,Tourists,FarewellScene,EverydayScenes}.ts` read motions internals (`collider-audit` tangle and partner contact, `HUMAN_FOOT_BEARING`, seated `point`); they need public audit readers from motion-core (and motion-everyday's seated `point`), requested in the dossier on 2026-12-10.
- `gallery/src/playground/data/playgroundActionParams.ts`, which injected the cast `sex` for `athletics`/`sprintStart`, is deleted in b597104ece (#5057) beside motion-core's c8dbf8edfe body sex; unverified until `test-build` and `test-run` pass the gallery on a head that carries both.
- #5068: no CI workflow ran the three older scenarios under `test/src/integration/` (`motion-take`, `production-check`, `prop-exchange`); `test-build` only type-checks them, and bd14446dfc's `test-run` step ran only #5064's scenario. 2c8cb6aca6 runs all four in one `test-run` step without `--include`; its first run, 48459748144, passed three and failed production-check's native-module scenario, whose spawned CLI inherited ttsx's `NODE_OPTIONS` preload, which served the check its compiled source. 6c2901ad8e starts each check process with only the case's node options, and `test-run` 48465049812 (5fc163f758) passed all four. The CLI digesting a hook's served source instead of the authored bytes stays scaffold-cli's (dossier 12:26 line). #5068's other acceptance item, the CI table in `.agents/skills/development/testing/running.md`, is a skill change, which `prompting/SKILL.md` leaves to the user's explicit order; tests-ci proposes it in its report.
- `.github/workflows/evidence.txt`: the evidence workflow is switched off by its extension since #4331/#4651; re-enabling it is the user's scope decision.
