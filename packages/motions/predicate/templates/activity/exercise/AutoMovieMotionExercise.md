# src/templates/activity/exercise/AutoMovieMotionExercise.ts#AutoMovieMotionExercise.exercise

## @evidence .agents/skills/contracts/templates.md#primitive-composition

`exercise` returns one act of a course into the exercise, a repeat of one repetition for each side that works, a course out of it, the gestures of the arms on both courses and the grips of what the hands hold.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Every position, contact and balance is stated as a wish or a join, with its place in a repetition as declared sums of seconds that the compiler reads. `side`, `still` and the durations of a grip are inputs of the author. Broken: `exerciseSet` sums a timeline and derives from the lifts when each part bears (`src/internal/exercise/exerciseSet.ts:22-145`). Repair: one contact for each part that excepts its lifts, once the engine reads `except`.

- satisfied: false

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

`AutoMovieMotionExercise.test.ts` reads from the declaration which parts bear the body in lunges, jumping jacks, crunches, calf raises, a plank and a seat at a wall, the seconds of repetitions, the weights in the balance, and that `alternates` is accepted only on unilateral stepping kinds. `AutoMovieMotionExercise.bodies.test.ts` plays `curl` through its beats, and `AutoMovieMotionExercises.manner.test.ts` plays `exercise` (`quietStand`) under a manner with two seeds, two skill table values, outside-id preservation, and planted-sole checks.

- satisfied: true
