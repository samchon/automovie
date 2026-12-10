# Combat scope (motion-combat)

Owner: motion-combat. Paths: public `packages/motions/src/{striking,grappling,firearm,reaction,sport,play,airborne,climbing,percussion}/**`, the internal folders the dossier's routing section lists for motion-combat, the `sport` and `striking` capture case files, and the `IAutoMovieMotionHuman<Family>*` interface files of the striking, gymnastics and sport families.

Not mine, composed only: `internal/human-reaction` (give, flinch, stagger, knockdown), `internal/weapon*`, `internal/touch-contact`, `internal/surface-swim`, `authoring/**`. Defects there go to their owners as cross-owner requests.

## Landed

| Commit | Content | Closes |
| --- | --- | --- |
| b576fa3c61 | `StageFight` (slap, backhand, poke, shove), `Grappling` holds (headlock, grab, choke, hairPull), `Reaction` rows (give, slapped, grabbed, pushed, leanBack, struggle, startle, wince, dodge); gallery binds 17 names | #4937, #4938, #4880, #4908 |
| 436463f55f | `Melee` (clubSwing, clubStrike, knife rows of `Fencing`) | #4939 |
| 9378ae0087 | WIP checkpoint by the cancelled session: clinch `headlock` grip (`internal/clinch/headlockRegions.ts`), dominant-hand StageFight rows, `stage-fight` capture cases, athletics reaction to the gun (`release` event), `AutoMovieMotionHumanMartialArt.martialArt` with reported draws, knee and swim #4875 tests | none (Refs only by message) |
| 0daf6c0a24 | reverted the `frontStance` gallery binding to `Workout.workout`: `frontStance` is not in `AutoMovieMotionHumanWorkout.Standing` (TS2769) | none |
| 6ee83dbbd5 | sprint start keys each arm with `Reach.arm` on the crouching body (no `humanPlacedArm`); set fit judged by film bounds; tests for f-small's set and the crouch's arm abduction | #4895; Refs #5004 |
| 9e9ce546fc | martial-art forms and stance phrases key their arms with `Reach.arm` (places in the shoulder's frame at each key); `frontStance` kind; lexicon `frontStance` moved to the martial-art params | Refs #4947, #4971 |
| 9e9668fa00 | grappling rows test split into one test per row | none |
| 6e217cc444 | the strike lexicon's 34 names as rows of punch, closeStrike, footStrike, kick and knee; the kick test reads the striking segment and the support heel instead of a weapon a landed kick never offers | Refs #4882, #4872, #4994 |
| 0c919ed04c | `stageSlap`, `stagePalmStrike`, `stageHeadbutt`, `duck`, `diveForCover`, `perturb`, `restrain`, `Firearm.draw`/`holster`; the nine skipped tests and the 0.3 m dodge restored | Refs #4936, #4940, #4941, #4960, #4862, #4882, #4994 |
| 30ac0a64a5 | `Kind2` excludes `frontStance`, which the martial-art plan stages itself, so `FORM` keys only the stance phrases (TS2741 on 6cbf03ce90 stopped every CI check) | Refs #4947 |

`test-run` 48380464973 (6cbf03ce90) ran every commit through 0c919ed04c. Red in my paths: StageFight rows, aim and stopped strikes (3), Fencing (3), Melee (2), Firearm shot, StrikeKick, Reaction rows, Court defender and both `prepareSprintStart` tests; the grappling rows pass. The shared type watch ran again from the lead's restart at 07:36:43 until the lead stopped it at 09:43 under user order 6, after which types are checked only in CI; its first pass (to 08:04) predated 30ac0a64a5. No CI had run after 6cbf03ce90 at that time: PR #5016 conflicts with master (tests-ci's #5005).

## Batch written 2026-12-10 08:40 (working tree, not yet committed)

| Change | Cause it fixes | Evidence |
| --- | --- | --- |
| Each strike template declares its family (`step`, `guard`, `defend`, `knee`, `punch`, `closeStrike`, `kick`, `footStrike`) | a row is placed under its own name (`jab`), so a cut table naming `punch` and the defence's telegraph table missed it | website 48370041768: kickboxing-round "step cannot be cut into jab"; boxing-counters "a jab is not a strike a defence reads" |
| `Strike.step` and `Strike.guard` accept `knee`, `closeStrike` and `footStrike` cuts | their tables named only step, guard, punch, kick and defend | the tables |
| `STRIKE_ROWS` is the one record of each row's fixed parameters; the rows spread it, and `readStrikeParams` gives the defence's telegraph and the punch's combination hand a row's technique and hand | a placed action records its author's parameters only, so a placed jab read as a punch with no technique (telegraph 0.6, not 0.4) | `IAutoMovieMotionHumanPlacedAction.params` |
| `prepareReachableStrikingRoll` refuses without the leftover `DIAG` dump | debugging text in a product refusal | the reason string |

Routed this round (dossier, 08:34): `Weapon.defend` earliest start (sparring), a two-foot level push (low-table-scramble, the aerialJump trial), a `Bearing.bear` hand shape for the sprint set's bridge hands (the two `prepareSprintStart` tests, my 6ee83dbbd5 regression), and an aim goal that slides along its line (firing-range, range-counter).

Open in my paths, not yet diagnosed by a run: boxing-class `m2.leadHook` (wrist 0.613 m from a 0.597 m arm; `Guard.advance` reads the entry, before the hook's trunk turn, and is capped at the stance length) and dojo `sensei.martialArt#2` (the choku-zuki hand 1.1 mm into the thigh at 2.403 s).

Type check of this batch, recorded 2026-12-10 09:09: the shared watch pass that started at 08:42:56, after every edit above and after 30ac0a64a5, finished at about 09:08 with no error in `striking`, `internal/striking-*` or `internal/martial-forms`. Its 15 errors are in the archetypes quadruped placement, the kneeling plan test, the benchmarks, the scaffold, the workout planning and the render draw session. The `Kind2` fix is therefore type-verified; the tests of the batch have not run yet (free RAM 0.3 to 0.9 GB since 08:50).

Capture findings, read 2026-12-10 08:49 to 09:09 from `campaign-capture` 48370042192 (983fa57fc1) against 48347133452 (510533188f, before e6dc51b9db). Each one below has the same verdict text in both runs, so none is a regression of today's commits:

| Family | Verdict | Cause as read from the code, before the diagnosis run | Owner |
| --- | --- | --- | --- |
| `striking-knee`, 25 of 26 bodies | `keys[1].goal`: no knee placement lays the ankle on its goal | `prepareFoldHumanReach` folds a knee strike's shank at the knee's flexion limit, so the ankle goal is reachable only when the hip lies exactly one thigh length from the knee goal. The knee plan drives the hips in by the lack plus `contact.point` when the goal is too far, which puts the hip inside that length, and never backs off when it is too near | the knee plan's thrust: mine; the fold's zero tolerance: motion-core |
| `striking-redirect`, 20 bodies | middle kick `keys[1].goal` as above; or `side`: a foot "does not enter planted" | the redirect kick reads its stance from the entry ankles while the kicking foot is already chambered, so the lead and rear can swap; the support foot enters on its ball, heel raised, where `Foot.pivot` refuses | `planKick`: mine |
| `striking-crosses` and `striking-fooled`, small against tall | `b.punch#1 keys[1].goal` 48 to 168 mm past the arm; the feint's lean 0.095 m short | `Guard.advance` closes the arm's lack along the floor only; the feint keeps no advance and `weaponStrike` places its shown point at a share of a travel the arm cannot reach | to confirm: `guard-footwork` and `weapon` are motion-core's |
| `striking-crosses` f-tall, `striking-kicks` f-tall and f-minus-one | contact committed 17 to 37 mm before the displayed surfaces touch; 73 to 78 mm penetration after two rear straights arrest on each other | the arrest of `human-hit-resolution` sweeps girth capsules, not the displayed colliders, and holds both arrested arms while the trunks keep turning | motion-core, to confirm |
| `striking-kicks` f-small | the ankle 915 and 445 mm from its authored goal just before the stop | not read yet | to diagnose |
| `grapple-plum` 11 mm, `grapple-collarSleeve` 51 mm | grip held within 10 mm | not read yet | `clinch`: mine; `Grip.on`: motion-core |

The diagnosis files (`scenario`, `kick` and `grapple` probes) wait outside the checkout for a slot with enough memory.

Bake refusals of `website` 48370041768 in my paths, triaged 2026-12-10 09:13 from the run's log:

| Scene or trial | Refusal | Cause | Next |
| --- | --- | --- | --- |
| collect-and-shoot `nia.throwBall#1` | a ball released at 10 to 30 degrees cannot reach the ring | the scene asks `style: "overarm"` (20 ± 10 degrees) for a basketball set shot; the ring lies 19.6 degrees above the release line, 0.95 m up over 2.67 m, so the refusal is right. No style plays the shot | #4915's `setShot` (mine, feature round), and the scene then calls it |
| swimming `ula.floating#1` | starts immersed, entered standing | `prepareSurfaceSwim`'s breaststroke (motion-core) ends standing, and `floating` (`internal/aquatic`, mine) admits only an immersed entry | a sourced lie-back entry from standing in water for `floating` and `treadWater` (feature round) |
| knife-drill `cal.fencingCut#1` | the hand 28.0 mm outside the arm's region at 0.356 s | `Fencing.cut` is `Weapon.stageBlade` (motion-core), the stageBlade wrist already routed | motion-core |
| boxing-class `m2.leadHook#1` | wrist 0.613 m from a 0.597 m arm | `Guard.advance` (`guard-footwork`, motion-core) measures the lack at the launch against a moving jaw and closes it along the floor only | confirm with the crosses probe, then route |
| dojo `sensei.martialArt#2`, trial `karatePunches` | a ring finger 1.1 and 32.4 mm inside the thigh | the bake predates 9e9ce546fc's keyed arms | rerun in the next bake |
| trial `racket` | `readyPosition` has no law | #4862 (mine, feature round) | |
| trial `aerialJump`, low-table-scramble, sparring | vertical push; defend 10 ms early | routed 08:34 | motion-core |

#4875 (seed and skill), status read 2026-12-10 09:20 from `AutoMovieMotionHumanVariation` calls per folder: the guard and the martial-art forms (a147169ac4), the knee's delivery (`knee variation` test), the sprint start's reaction to the gun and `throwBall`'s release angle draw by seed and skill. Still uniform in my paths: `catchObject` (`internal/court-ball`) and `floating` and `treadWater` (`internal/aquatic`). `climbLadder` lives in `internal/action-preparation/climb-ladder`, a motion-core folder by the routing rule, though #4875's table names it mine.

## Stage-fight rows

| Command | Row of | Fixed |
| --- | --- | --- |
| slap, backhand, poke, shove | `Touch.touch` | effector, tap or press, 1 stroke, dominant hand |
| grab, hairPull, choke | `Touch.touch` | palm or fingertips, squeeze, 1 stroke |
| headlock | `Grappling.clinch` | `headlock` grip, from behind |
| slapped, grabbed, pushed, leanBack | `give` | region and direction |
| startle, wince | `Reaction.flinch` | intensity |
| dodge | `Strike.step` | one side step |
| stageSlap | `StageFight.slap`'s touch | `clear: 0.5`, no contact |
| duck | `Everyday.crouch` | partial, 0.3 s hold |
| diveForCover | `Floor.lieDown` | prone, 3 s hold |
| shoved | none yet | waits on a standalone stagger (motion-core, dossier request) |

## Capture round 2026-12-10 00:31 (still the latest stills)

Run `node:capture --case stage-fight,athletics --verdicts`, m-average. Every refusal below is the arm trajectory planner's or the staged blade's (motion-core; dossier request 2026-12-10).

| Case | Result | Finding |
| --- | --- | --- |
| stagefight-slap | refused | the hand through the partner's neck, 26.7 mm |
| stagefight-backhand, poke, shove, hairPull | refused | forearm or hand through the partner's forearm, upper arm or chest, 23 to 50 mm |
| grapplehold-grab | plays, reject | the arm swings out sideways to near horizontal and back on the approach (planner detour) |
| grapplehold-choke | plays, reject | both elbows flare out on the approach; 2.2 s both performers' arms sweep to a T on release |
| melee-clubSwing, clubStrike | refused | staged blade misses reach by 18.7 mm; cut needs 1.67 times its time |
| evade | refused | `wince` ramps exceed the window by 3e-17 s |
| athletics-set | pass | hands on the line, knees 90 and 117 |

## CI red in my paths (test-run 48353118776, head f461907fdd)

| Suite | Test | Cause |
| --- | --- | --- |
| `grappling/AutoMovieMotionHumanGrappling.test.ts` | rows | 120 s timeout: eight `Touch.touch` preparations through the arm planner, about 20 s each (9e9668fa00 splits the test; the cost is motion-core's) |
| `sport/AutoMovieMotionHumanMartialArt.test.ts`, `internal/martial-forms/martial-art/plan.test.ts` | chokuZuki timing, refusals | arm planner refused each 0.2 s punch: "faster than the law's own pace; feasible at least 2.6 s" (9e9ce546fc removes the planner from the forms) |
| `internal/martial-forms/MartialArtStancePhrase.test.ts` | stance phrase | arm planner: spine 10.3 mm inside leftLowerArm at 0.449 s (9e9ce546fc, as above) |
| `sport/AutoMovieMotionHumanCourt.test.ts` | defender placed walk | arrival misses the authored point or heading |
| `sport/AutoMovieMotionHumanThrowing.test.ts` | catch give seed test; styled display | 120 s timeout; overarm `flight.launch` differs from the row's release |

Other owners' red that touches my families: `authoring/AutoMovieMotionHumanBase.test.ts` swim cadence (motion-core's `surface-swim` draws the period since b9745b541c; the test expects 1.4 s), `AutoMovieMotionHumanIntercept.test.ts` two-hand catch, `AutoMovieMotionHumanWeapon.test.ts` miss/feint events, `AutoMovieMotionHumanReach.test.ts` strike wind-up keys.

## Skips and shrunk inputs restored (supervisor audit 2026-12-10 03:16)

9378ae0087, written by an earlier motion-combat session, skipped nine tests that were active (and red) at its parent and shrank two inputs to dodge refusals. Every one is active again with its original input; a red test now names its cause instead of hiding it.

| Test or case | Cause | Owner |
| --- | --- | --- |
| `StageFight` rows and aim (partner 0.45 m again, not 0.55 m) | arm planner: no clear touch path to a partner's face or chest | motion-core |
| `Fencing` cut, feint, thrust; `Melee` knife rows, bare-hand swing | `Weapon.stageBlade` lays the wrist 0.62 to 0.68 m from a 0.569 m arm | motion-core |
| `Firearm` shot | keyed `Reach.arm` turns the gun hand 1 degree of the recoil pose's 10 in the 0.07 s rise | motion-core |
| `StrikeKick` striking legs | the test asserted a weapon on a kick that lands on a bag; `Weapon.strike` offers the limb for a `stop` alone since #4331. The test now reads the leg segment nearest the mark at `impact` and asserts no weapon | motion-combat (the test) |
| `Reaction` dodge, `stage-fight` case `evade`: `length` 0.3 m again, not 0.15 m | `Guard.prepareStep` bounds a step's length by the entry's ankle span (`readHumanGuardStance`), so from a square standing entry no side step passes the hip width | motion-core |

## Arm placement in the old-style laws

- Cause: `planSprintStart`, `martial-art/plan` and `MartialArtStancePhrase` placed arms with `humanPlacedArm` and `humanArmPlannedTogether`, which run the two-arm trajectory planner (`planHumanArmTrajectory`, 1.4 to 1.8 s per preparation, `.wiki/optimization/rebaseline.md`). Its pace bound refused a 0.2 s punch, and its clearance search routed the sprinter's hands out to the side (#4895).
- Fix (6ee83dbbd5, 9e9ce546fc): each law plans every channel but the arms and returns the arms' places; the template keys each arm with the public `AutoMovieMotionHumanReach.arm` without `keep`, a keyed limb track (`internal/reach/keyedLimb.ts`): each key fitted once on the body beneath (`AutoMovieMotionHumanAuthoring.over`), minimum-jerk quintics between stop keys, no planner. Keyed stages are rest to rest, so a place held for no time is a stage without `end`.
- Lost with the planner: the choku-zuki's flank knot (`prepareChokuZukiPath`) and the tai chi transfer's sideways rollback of a forearm radius; the tucked and front elbow presets stand for them until a capture shows otherwise.
- Not yet measured: the preparation time before and after (baseline 3.57 s per sprint preparation in `rebaseline.md`).
