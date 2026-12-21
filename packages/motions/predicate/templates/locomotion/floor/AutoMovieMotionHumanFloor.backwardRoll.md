# src/templates/locomotion/floor/AutoMovieMotionHumanFloor.ts#AutoMovieMotionHumanFloor.backwardRoll

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Select the backward transverse roll.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Delegates props to roll with direction set to "backward". Computes no backward tuck curvature, overhead palm-push clearance or recovery balance kinematics.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

See `src/templates/locomotion/floor/AutoMovieMotionHumanFloor.test.ts` ("both transverse turns pass over the back before returning to the feet"). The test runs `backwardRoll` with the same tuck and four phase durations and verifies `tucked`, `over`, `rolled` and `risen` occur in strictly ascending film seconds.
