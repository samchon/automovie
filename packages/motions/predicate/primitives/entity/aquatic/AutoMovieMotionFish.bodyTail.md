# src/primitives/entity/aquatic/AutoMovieMotionFish.ts#AutoMovieMotionFish.bodyTail

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Returns an entity movement declaring a lateral transverse body-tail wave in XZ; the compiler evaluates the wave for the fish.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Writes a literal wave travel with X plane and transverse amplitudes shape from the authored amplitudes and timing, without sampling.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionFish.bodyTail: Returns an entity movement declaring a lateral transverse body-tail wave in XZ; the compiler evaluates the wave for the fish. The public SDK test `packages/motions/src/primitives/entity/aquatic/AutoMovieMotionFish.test.ts` ("the body-and-tail pose swims the stock fish archetype on its own hinges") exercises `AutoMovieMotionFish.bodyTail` directly and asserts that the body-and-tail pose swims the stock fish archetype on its own hinges.
