# src/templates/activity/exercise/AutoMovieMotionExercise.ts#AutoMovieMotionExercise.exercise

## @evidence .agents/skills/contracts/templates.md#primitive-composition

`exercise` returns one act that stands still, goes through the positions of the named exercise and closes, with the arms and the weights' grips beside the course.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

`side`, `still`, and the grip closing durations (`loads.arrives`, `loads.closes`) are required authored inputs (`AutoMovieMotionExercise.ts:56-79,120-127`). Lowering uniform repetitions without per-beat `seconds` overrides into `AutoMovieMotionPassage.repeat` is a lossless structural lowering locked by `AutoMovieMotionExercise.test.ts:51-92`, computing no hidden physical values.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

`AutoMovieMotionExercise.test.ts` plays `reverseLunge`, `curl`, `plank`, `wallSit` on a thing, `loads`, `alternates`, `ground`, and `stood` through the SDK. Local Vitest was not yet run per PR #7530 rules.

- satisfied: true
