# src/primitives/entity/aquatic/AutoMovieMotionFish.ts#AutoMovieMotionFish.bodyTail

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Returns an entity movement declaring a lateral transverse body-tail wave in XZ; the compiler evaluates the wave for the fish.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Writes a literal wave travel with X plane and transverse amplitudes shape from the authored amplitudes and timing, without sampling.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

The source function `AutoMovieMotionFish.bodyTail` keeps its promise: Returns an entity movement declaring a lateral transverse body-tail wave in XZ; the compiler evaluates the wave for the fish. No valid SDK test in the checkout currently exercises this function's own promise; it remains a reported test blocker.
