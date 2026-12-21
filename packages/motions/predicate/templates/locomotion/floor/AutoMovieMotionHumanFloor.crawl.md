# src/templates/locomotion/floor/AutoMovieMotionHumanFloor.ts#AutoMovieMotionHumanFloor.crawl

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Bind crawl to a counted chest-down cycle sequence with an optional balance operation.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Builds AutoMovieMotionHumanBase.crawl with the authored kind, count, stride and lift across lower, counted down (cycle * count) and optional inchworm rising phases plus an optional balanceKeep operand. Computes no limb-swing trajectories, stride kinematics or floor-clearance integration.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

See `src/templates/locomotion/floor/AutoMovieMotionHumanFloor.test.ts`. The test checks liftoff events on successive cycles. This SDK case is unverified.
