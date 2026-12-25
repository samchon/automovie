# src/templates/activity/exercise/AutoMovieMotionExercise.ts#AutoMovieMotionExercise.exercise

## @evidence .agents/skills/contracts/templates.md#primitive-composition

`exercise` returns one act that stands still, goes through the positions of the named exercise and closes, with the arms and the weights' grips beside the course.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

It chooses the right side when none is stated, sets 0.3 s of standing and derives the grip times `STILL / 3` and `2 * STILL / 3` (`AutoMovieMotionExercise.ts:113`, `119`, `218`), and picks a cycle or a course by whether `seconds` is stated (`AutoMovieMotionExercise.ts:120`). Required: take the side and the times from the author and keep one form of the way.

- satisfied: false

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

`AutoMovieMotionExercise.test.ts:39-92` plays `reverseLunge` and `curl` only; the other kinds, `loads`, `alternates`, `ground`, `stood` and an exercise on a thing are not played there. Required: play them through the SDK. The suite was not run in this review.

- satisfied: false
