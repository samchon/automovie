# src/templates/locomotion/floor/AutoMovieMotionHumanFloor.ts#AutoMovieMotionHumanFloor.turnOver

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Use lieDown to follow the chosen side to the final posture.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Builds a one- or two-stage floor route, inserting "lateralLeft" or "lateralRight" from props.via before "prone" or "supine" or targeting a lateral side directly, and delegates to descend. Computes no roll torque, shoulder clearance or surface contact transitions.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

See `src/templates/locomotion/floor/AutoMovieMotionHumanFloor.test.ts`. The test checks the intermediate left side and supine arrival. This SDK case is unverified.
