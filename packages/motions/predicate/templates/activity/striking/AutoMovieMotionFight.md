# src/templates/activity/striking/AutoMovieMotionFight.ts#AutoMovieMotionFight.guard

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`sharedMoment` keeps the standing cue common to root axes and footholds, which could otherwise read distinct offsets. Each hand retains its own `Posture.show` occurrence. `AutoMovieMotionFight.bodies.test.ts` still needs the varied standing cue on both leads. Compare palm and foot displacement within 0.5% of arm and leg length respectively and held rotations within 0.5°.

`internal/fight/fightCourse.ts` keeps the lead foot until `loads`, raises it at `passes` and places it at `guard`. The rear heel releases at `guard` while the rear toe pivot continues. `sized.times` declares the half stride and hip drop. `grip.shape` maps each hand independently of `fistRaised`. Motions must still establish the planted sites, palm targets and rates for a different stance length on both leads.

Composes a `Passage.course` of the authored step into the stance from the begin with each side's `Striking.guard` of a fist and `Posture.show` of its closing hand. `arrival` is the course's guard beat and ends the act. `stood` is a wiring reference that defaults to the begin.

`AutoMovieMotionFight.test.ts` reads, for either foot ahead, which soles bear in each beat, the beat lengths and that both fists come to the jaw. `AutoMovieMotionFight.bodies.test.ts` plays both leads and a guard from another stand. `AutoMovieMotionFight.manner.test.ts` varies the four beat lengths through `checkVaried` (both seeds, fresh replay, two table rows) and reads the landed feet and closed fingers.

Earlier CI ran 16 cases in the three cited Motions test files. 10 passed and 6 failed. The mirrored guard and blow, guard from another stand, jab at the bag, varied guard and varied shadow jab failed. The guard under a manner missed support.

`AutoMovieMotionFight.bodies.test.ts` and `AutoMovieMotionFight.manner.test.ts` now compare the ordered guard beats, pose and one-sided rates, including the supporting foot. In earlier CI, the mirrored stance, guard from a stated stand and varied guard failed. Motions and Kinematics still need to resolve these playback failures and pass the new joins in the full suite.

The mirrored guard in `AutoMovieMotionFight.bodies.test.ts` checks the sum of the four stated approach durations against 0.9 s, the end alias and both hands and heels at arrival. The reported Fight failures in earlier CI leave this playback unverified.

A hand can close before its fist reaches the jaw. `AutoMovieMotionFight.test.ts` now changes `handArrives` from 0.2 to 0.4 s and checks both hand arrivals while comparing the entire step and both fist declarations for equality. This control awaits execution and review.

`fist` in `AutoMovieMotionFight.ts` now gives each raised palm the `guard` choice. Its `Reach.bring` arrival names `@Striking/arrival`, which names `@Fight/goes/guard`. The hand closure still takes its own duration. Motions must verify that chain under the varied step and both starting leads.

In `AutoMovieMotionFight.manner.test.ts`, the guard test interrupts the step between `way/goes/loads` and `way/goes/passes` and checks the incoming sole motion. The other fighter must still plant the lead foot and close both fists.

- satisfied: false

# src/templates/activity/striking/AutoMovieMotionFight.ts#AutoMovieMotionFight.strike

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The outer `goes` course and `blow` kept executing when the inner `way` was cut. Their planned moments must remain available, but their actions must receive the same interruption. `FightWay` gives the inner group a distinct label so its cut and standing reference bind to the same `Fight` group as the course and blow. The shadow reach and the partner impact both need a cut before contact and a second, uninterrupted fighter as a control.

`sharedFrame` binds the pivot ground and `sharedMoment` binds the initial pose across the stance and blow. Independent readings could shift a pivot on the switch. Compare the striking site within 0.5% of the striking limb length and torso attitude within 0.5° including twist. Impact speed, support and turn count remain independent requirements in `AutoMovieMotionFight.bodies.test.ts`. Current playback is unverified.

`strikingEnd` selects the authored site. `fightCourse` passes winding endpoints to the compiler and names the switch, support and landing intervals. A shadow strike aliases `arrival0` and `arrival1`. Only a shadow return with a raised fist requests `cleared` and `fistBack`. A partner uses `Striking.blow` with the supplied speed or no speed goal and an X reflection for the right lead when speed is supplied. `comesLast` bounds `end` by both recoveries. The moving support, turn sense and impact rate remain separate playback obligations.

The course and the blow share `guard`, `turn` and `contact`. A shadow strike uses `Reach.through`. The blow supplies `shape`, `push`, `sinks` and `kicks`. A non-kick starts at `goes/guard`. A kick starts at `goes/bears` with signed `bears` and `draws` from the kick. The timing supplies `lowers` (`AutoMovieMotionFight.ts:176-207`).

`AutoMovieMotionFight.test.ts` reads the soles of each beat of a kick and a jab, a switched jab, mirroring, how far a `teep` and an `armada` turn back the hips, the blow's moments and tabled times. `AutoMovieMotionFight.bodies.test.ts` plays a `teep` at nobody with both leads and a jab at a bag. `AutoMovieMotionFight.manner.test.ts` varies the wind, drive and settle of a shadow jab through `checkVaried`.

Earlier CI ran 16 cases in the three cited Motions test files. 10 passed and 6 failed. The mirrored guard and blow, guard from another stand, jab at the bag, varied guard and varied shadow jab failed. The jab at the bag exceeded an acceleration limit. The varied shadow jab had both support and acceleration errors.

`AutoMovieMotionFight.test.ts` checks the declared chest turns and elbow joint, bend and tolerance for every row of `BLOWS` from each lead. Both cases passed. `AutoMovieMotionFight.bodies.test.ts` and `AutoMovieMotionFight.manner.test.ts` now check moving joins and the contact bend. Earlier CI failed the mirrored blow, jab against a bag and varied jab. Motions still needs successful playback, including the remaining blows in `executable/cases/staged/strikeCases.ts`.

The left and right shadow kicks now check the ordered guard, turn and contact events and rates of both soles, trunk and chest, followed by recovery. A mirrored pose alone cannot establish these timings. The Fight failures reported in earlier CI still require a passing run of the blows.

The windup and return tables have identical rows in the shadow jab. Comparing only their values could miss accidental reuse. `AutoMovieMotionFight.test.ts` now checks the identity of each table at `goes/winds` and `fistBack` and checks the authored hand timing at both hand arrivals. This control awaits execution and review.

`AutoMovieMotionFight.test.ts` maps the public `head` name to `chin` and changes only the target to `chest`. The former `face` mapping produced TS2353. For either lead the striking palm stays until `@Fight/blow/begin`. The compiler must resolve that finite hold to a point at the guard beat. The opposite palm has an open hold. `AutoMovieMotionFight.bodies.test.ts` ties both arrivals, the punching palm’s release and `blow/begin` to the guard beat. The run timed out before a case verdict and predates the corrected fixture.

In `AutoMovieMotionFight.manner.test.ts`, the shadow jab stops its `way` between `turn` and `contact`. The separately declared `goes` and `blow` keep their clocks, and the companion jab must still extend and settle.

- satisfied: false
