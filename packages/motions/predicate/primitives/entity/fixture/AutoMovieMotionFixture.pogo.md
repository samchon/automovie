# src/primitives/entity/fixture/AutoMovieMotionFixture.ts#AutoMovieMotionFixture.pogo

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Returns an entity movement declaring a hop course at a fixed point with the tip planted; the compiler simulates spring compression and rebound.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Builds the literal hop course with distance zero and a planted tip travel from the authored hop settings, without integrating the spring.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

The source function `AutoMovieMotionFixture.pogo` keeps its promise: Returns an entity movement declaring a hop course at a fixed point with the tip planted; the compiler simulates spring compression and rebound. No valid SDK test in the checkout currently exercises this function's own promise; it remains a reported test blocker.
