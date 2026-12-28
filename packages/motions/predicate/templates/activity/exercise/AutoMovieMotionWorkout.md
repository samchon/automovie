# src/templates/activity/exercise/AutoMovieMotionWorkout.ts#AutoMovieMotionWorkout.workout

## @evidence .agents/skills/contracts/templates.md#primitive-composition

`workout` returns one act: the start position, the repetitions with their holds and the way back.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Positions, period, count, holds and stance are the author's; the function only chains them. `AutoMovieMotionPassage.repeat` delegates duplicate moment checking to the compiler (`AutoMovieMotionPassage.repeat.test.ts`), and `act` places statements into one labelled group without rewriting (`src/internal/statement/labelled.test.ts`, `packages/kinematics/src/internal/staging-reading/findEntry.labels.test.ts`).

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

`AutoMovieMotionWorkout.test.ts:25-94` checks the moments, the positions of every pass, the bearings, the holds and the return against values derived from the inputs, with and without `arrives`. It is green in CI on `34c2cd1e2b1`. `AutoMovieMotionExercises.manner.test.ts` plays `workout` under a manner with two seeds, two skill table values, outside-id preservation, and return checks.

- satisfied: true
