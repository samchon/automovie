# src/primitives/entity/prop/AutoMovieMotionProp.ts#AutoMovieMotionProp.bake

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Returns a rigid movement declaring a fixed playing surface, a moving ball and target rigid profiles on a level floor; the compiler simulates the rollout.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Builds literal profile bodies through local placed and level helpers and sets end to release plus duration, without simulating lane or table collisions.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

The source function `AutoMovieMotionProp.bake` keeps its promise: Returns a rigid movement declaring a fixed playing surface, a moving ball and target rigid profiles on a level floor; the compiler simulates the rollout. No valid SDK test in the checkout currently exercises this function's own promise; it remains a reported test blocker.
