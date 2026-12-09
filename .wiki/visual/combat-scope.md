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

All three are committed locally, unverified until the next test-run after the push.

## Stage-fight rows

| Command | Row of | Fixed |
| --- | --- | --- |
| slap, backhand, poke, shove | `Touch.touch` | effector, tap or press, 1 stroke, dominant hand |
| grab, hairPull, choke | `Touch.touch` | palm or fingertips, squeeze, 1 stroke |
| headlock | `Grappling.clinch` | `headlock` grip, from behind |
| slapped, grabbed, pushed, leanBack | `give` | region and direction |
| startle, wince | `Reaction.flinch` | intensity |
| dodge | `Strike.step` | one side step |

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

## Arm placement in the old-style laws

- Cause: `planSprintStart`, `martial-art/plan` and `MartialArtStancePhrase` placed arms with `humanPlacedArm` and `humanArmPlannedTogether`, which run the two-arm trajectory planner (`planHumanArmTrajectory`, 1.4 to 1.8 s per preparation, `.wiki/optimization/rebaseline.md`). Its pace bound refused a 0.2 s punch, and its clearance search routed the sprinter's hands out to the side (#4895).
- Fix (6ee83dbbd5, 9e9ce546fc): each law plans every channel but the arms and returns the arms' places; the template keys each arm with the public `AutoMovieMotionHumanReach.arm` without `keep`, a keyed limb track (`internal/reach/keyedLimb.ts`): each key fitted once on the body beneath (`AutoMovieMotionHumanAuthoring.over`), minimum-jerk quintics between stop keys, no planner. Keyed stages are rest to rest, so a place held for no time is a stage without `end`.
- Lost with the planner: the choku-zuki's flank knot (`prepareChokuZukiPath`) and the tai chi transfer's sideways rollback of a forearm radius; the tucked and front elbow presets stand for them until a capture shows otherwise.
- Not yet measured: the preparation time before and after (baseline 3.57 s per sprint preparation in `rebaseline.md`).
