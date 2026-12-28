# src/templates/activity/exercise/AutoMovieMotionExercise.ts#AutoMovieMotionExercise.exercise

## @evidence .agents/skills/contracts/templates.md#primitive-composition

`exercise` returns one act of a course into the exercise, a repeat of one repetition for each side that works, a course out of it, the gestures of the arms on both courses and the grips of what the hands hold.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Every position follows the one before it by its own delay, and `exerciseSet` declares one contact per resting part with `except` exclusions (`1cc6ee6c7b8`). `side`, `still` and the durations of a grip are inputs of the author. Broken: the builder writes one exclusion and one moment path for every pass, counting passes and turns, and chooses where a first contact lies by comparing authored lift moments (`src/internal/exercise/exerciseSet.ts:72-123`). Repair: exclusions and moment names that a cycle states once for every pass.

- satisfied: false

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

`AutoMovieMotionExercise.test.ts` reads from the declaration which parts bear the body in lunges, jumping jacks, crunches, calf raises, a plank and a seat at a wall, the seconds of repetitions, the weights in the balance, and that `alternates` is accepted only on unilateral stepping kinds. `AutoMovieMotionExercise.bodies.test.ts` plays `curl` through its beats, and `AutoMovieMotionExercises.manner.test.ts` plays `exercise` (`quietStand`) under a manner with two seeds, two skill table values, outside-id preservation, and planted-sole checks. Broken: the lunge, plank and wall-seat cases of `AutoMovieMotionExercise.bodies.test.ts` fail in CI job 161541813975 on `2619dfed0b8`, and `1cc6ee6c7b8` changed the source with no completed run of them since. Repair: their playback, without easing the cases.

- satisfied: false
