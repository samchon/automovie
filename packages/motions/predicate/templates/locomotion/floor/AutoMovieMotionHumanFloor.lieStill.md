# src/templates/locomotion/floor/AutoMovieMotionHumanFloor.ts#AutoMovieMotionHumanFloor.lieStill

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Use lieDown for the specified pose and hold.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Delegates props to lieDown with from set to "standing" so the requested lying or seated posture follows the standing descent stages and holds for props.hold. Computes no posture settling offsets or ground-plane elevations.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

See `src/templates/locomotion/floor/AutoMovieMotionHumanFloor.test.ts`. The prone test checks the knee and hand transfers. This SDK case is unverified.
