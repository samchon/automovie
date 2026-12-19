# src/primitives/entity/aircraft/AutoMovieMotionSpacecraft.ts#AutoMovieMotionSpacecraft.orbit

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Returns an entity movement declaring an orbit course from authored elements, epoch and mu; the compiler propagates the orbit.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Copies elements, epoch and mu into the orbit entry literal without evaluating orbital state.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionSpacecraft.orbit: Returns an entity movement declaring an orbit course from authored elements, epoch and mu; the compiler propagates the orbit. The public SDK test `packages/motions/src/primitives/entity/aircraft/AutoMovieMotionSpacecraft.test.ts` ("orbit coasts on authored elements at their radial distance") exercises `AutoMovieMotionSpacecraft.orbit` directly and asserts that orbit coasts on authored elements at their radial distance.
