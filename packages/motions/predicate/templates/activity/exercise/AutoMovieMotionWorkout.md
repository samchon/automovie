# src/templates/activity/exercise/AutoMovieMotionWorkout.ts#AutoMovieMotionWorkout.workout

## @evidence .agents/skills/contracts/templates.md#primitive-composition

`workout` returns one act: the start position, the repetitions with their holds and the way back.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Positions, period, count, holds and stance are the author's; the function only chains them.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

`AutoMovieMotionWorkout.test.ts:25-94` checks the moments, the positions of every pass, the bearings, the holds and the return against values derived from the inputs, with and without `arrives`. The suite was not run in this review.

- satisfied: true
