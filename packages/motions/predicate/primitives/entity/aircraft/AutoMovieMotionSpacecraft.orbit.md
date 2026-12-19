# src/primitives/entity/aircraft/AutoMovieMotionSpacecraft.ts#AutoMovieMotionSpacecraft.orbit

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Returns an entity movement declaring an orbit course from authored elements, epoch and mu; the compiler propagates the orbit.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Copies elements, epoch and mu into the orbit entry literal without evaluating orbital state.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

The source function `AutoMovieMotionSpacecraft.orbit` keeps its promise: Returns an entity movement declaring an orbit course from authored elements, epoch and mu; the compiler propagates the orbit. No valid SDK test in the checkout currently exercises this function's own promise; it remains a reported test blocker.
