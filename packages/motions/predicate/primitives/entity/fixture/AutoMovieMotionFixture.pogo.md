# src/primitives/entity/fixture/AutoMovieMotionFixture.ts#AutoMovieMotionFixture.pogo

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Returns an entity movement declaring a hop course at a fixed point with the tip planted; the compiler simulates spring compression and rebound.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Builds the literal hop course with distance zero and a planted tip travel from the authored hop settings, without integrating the spring.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionFixture.pogo: Returns an entity movement declaring a hop course at a fixed point with the tip planted; the compiler simulates spring compression and rebound. The public SDK test `packages/motions/src/primitives/entity/fixture/AutoMovieMotionFixture.test.ts` ("a pogo hops on its spring for the authored count") exercises `AutoMovieMotionFixture.pogo` directly and asserts that a pogo hops on its spring for the authored count.
