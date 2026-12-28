# src/templates/activity/exercise/AutoMovieMotionExercise.ts#AutoMovieMotionExercise.exercise

## @evidence .agents/skills/contracts/templates.md#primitive-composition

`exercise` returns one act of a course into the exercise, a repeat of one repetition for each side that works, a course out of it, the gestures of the arms on both courses and the grips of what the hands hold.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Every position, contact and balance is stated as a wish or a join, with its place in a repetition as declared sums of seconds that the compiler reads. `side`, `still` and the durations of a grip are inputs of the author. `exerciseSet` declares one contact per resting part with `except` exclusions. Broken: it still finds positions by index arithmetic, builds prefix and wrapped sums, writes moment paths and exclusions for every pass, and chooses where a first contact lies by comparing authored lift moments (`src/internal/exercise/exerciseSet.ts:50-154`). Repair: general periodic position times and exclusions in the engine.

- satisfied: false

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

`AutoMovieMotionExercise.test.ts` reads from the declaration which parts bear the body in lunges, jumping jacks, crunches, calf raises, a plank and a seat at a wall, the seconds of repetitions, the weights in the balance, and that `alternates` is accepted only on unilateral stepping kinds. `AutoMovieMotionExercise.bodies.test.ts` plays `curl` through its beats, and `AutoMovieMotionExercises.manner.test.ts` plays `exercise` (`quietStand`) under a manner with two seeds, two skill table values, outside-id preservation, and planted-sole checks. Broken: the lunge, plank and wall-seat cases of `AutoMovieMotionExercise.bodies.test.ts` fail in CI job 161541813975 on `2619dfed0b8`. Repair: their playback, without easing the cases.

- satisfied: false
