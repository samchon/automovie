# src/templates/activity/exercise/AutoMovieMotionWorkout.ts#AutoMovieMotionWorkout.workout

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`AutoMovieMotionWorkout.ts` binds `starts` to `begin` when already in position or to the authored arrival otherwise. Each `Contact.hold` shares that start and lasts to `worked`, the end of `Passage.repeat`. The repeat receives the period, count, phase, overlap, poses and contacts of the set. `returned` starts each `Reach.bring` at `worked` and bounds `end` by all their arrivals. An empty return ends at `worked`. The stance bearings continue outside the interrupted group.

`AutoMovieMotionWorkout.test.ts` checks moments, positions of every pass, bearings, holds and return against values derived from the inputs, with and without `arrives`. `AutoMovieMotionExercises.manner.test.ts` varies `arrives`, `period`, the return time and one bend value through `checkVaried` (both seeds, fresh replay, two table rows) and reads the raised bend and the return.

`AutoMovieMotionWorkout.test.ts` checks the arm and weight at `starts`, `worked` and `end`. At release the weight rests on the table, with zero linear and angular velocity on both sides. With two returns the first tip must arrive at 3.1 s and the second at 3.3 s. The act ends at the later arrival.

Earlier CI passed all 5 cases in the two cited Motions test files. Those results predate the current test changes.

With 0.45 and 0.5 m bars the first bend reaches both limits. Calling the second lift off at 1.25 s cuts the rise short. `assertMovingCut` checks the moving tip, angles, rates against one-sided differences, events and contacts. All eight cases in the two files passed in the earlier run.

The cited run predates the current `leading` and `stood` assembly. Motions needs a start already in position, a deferred zero approach and a positive approach compared at `starts` and `worked`. The hold and the cycle must still release together during a moving cut, with no new delay in either return.

For the exercise, compare the moving attachment in bar or pedal coordinates at entry and on both sides of every pass. Use 0.5% of the attachment’s rest span for position and for any change in that span, and 0.5° for the shortest rotation including twist. A shifted pass boundary or an extra grip release fails independently of those limits.

- satisfied: false
