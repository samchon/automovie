# src/templates/locomotion/walking/AutoMovieMotionAnimal.ts#AutoMovieMotionAnimal.does

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The loop over `feet` dropped a stand declared for a site outside that list. A row names those contacts explicitly. Motions must pass them through to the same course as the listed feet so an unknown site reaches the compiler. A joint identifier with more than one dot also lost its suffix, which could turn an invalid request into a valid joint. Both a missing site and an unresolved axis still need playback findings alongside valid contacts.

`sharedFrame` gives separate names to the trunk and ground. Independent draws previously allowed false slip between the initial held support and the live platform. `AutoMovieMotionAnimal.test.ts` still needs the varied moving support and final landings together. Compare local displacement within 0.5% of the authored body size, rotation within 0.5° and unchanged dimensions within 0.5% of each original length. These limits are independent of the wider authored goal tolerances.

In `internal/legged/ANIMAL_ACTS.ts`, the returning forefeet of a rear arrive at the last beat, `lands`. An interval beginning there and ending at the same instant is empty. A final arrival needs a point goal using the facing site, the same target and hold, and the row’s approach cue. The rear and the last step of the spin still need their foot placement and incoming rates compared at that instant.

`internal/legged/IAnimalAct.ts` ends a null stand or rest at the end of the act. Passing null straight through `Passage.course` instead kept it until staging ended. A following act could inherit a planted foot or a torso pinned to its former support. Bind both kinds of release to the outer `Animal` end and preserve explicit earlier departures. `gone` expresses translation in the held trunk axes, and `carried` takes the foothold from the initial ground to the live ground. Motions still needs consecutive acts on a moving support, with a cut before the last beat, to establish release, pose and rates for both support kinds.

Composes a named row of `ANIMAL_ACTS`, or an authored row, into the trunk's path or goals, a `Passage.course` of the feet's stands, rests and beats, an optional keyed posture and one wave of swinging joints. Tolerances are fixed at 0.02 of `size` with 4 degrees, and 0.03 of `size` with 40 degrees in the air. The row supplies `others` for each foot it does not name. Each stand states its interval. An omitted turn is zero and an omitted slide is false. `AutoMovieMotionAnimal.test.ts` compares empty and planted `others` and checks a further support on the ground or bench.

`AutoMovieMotionAnimal.test.ts` plays an absent support, planted feet on a moving platform with and without a cut, `spin` and its image and a custom row and its image on a two-bar rig, and reads the declarations of `lie`, `sit`, `leap`, `rear`, `openTrunk` and swinging joints. `matrix.test.ts` reads every named act on a horse for unknown parts, and `ANIMAL_ACTS.test.ts` checks bends, swings and stand order. `AutoMovieMotionAnimal.manner.test.ts` varies the two beat durations of an `openTrunk` act through `checkVaried` (both seeds, fresh replay, two table rows).

Earlier CI ran 74 cases in the four cited Motions test files. 72 passed and 2 failed. Both quarter-turn spins failed. Both spins had support and acceleration errors.

The sliding stand first failed to find the phase of a held frame. After Kinematics corrected the boundary lookup, the foot still sank 35.92 mm while travelling 62.4 mm. Its point site turned with the shank, so the template now takes the slide axes from the ground at the start. `AutoMovieMotionAnimal.test.ts` checks each initial foot against the box top, changes `ready` from 0.4 to 0.5 s and uses `sets` for the outward and return beats. Both cases previously passed, including the joins and both support heights. Motions and Kinematics still need passing playback of both spins with the new join checks and coverage of the other named acts.

The public named-act table in `AutoMovieMotionAnimal.test.ts` states an independent beat, bearing sites and end for each of the 39 names. It checks both clocks and the bearing sites at that beat. The platform interruption also checks the contact count, end events and foot speed from both sides. The synthetic support diagnostic moved to `internal/test/staging/traceActFailure.test.ts` with the same platform and rider.

The Animal failures reported in earlier CI prevent a playback claim based on the named declarations or the earlier spin run.

In `AutoMovieMotionAnimal.manner.test.ts` both `foot0` and `foot1` consume the row’s `others` support from the beginning. The `low` and `back` events now check the rates and poses of both planted feet and the trunk. The varied row cannot establish the other named rows without their own playback.

- satisfied: false
