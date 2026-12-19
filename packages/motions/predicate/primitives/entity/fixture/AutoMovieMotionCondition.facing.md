# src/primitives/entity/fixture/AutoMovieMotionCondition.ts#AutoMovieMotionCondition.facing

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Returns a finished-film facing condition tie between an actor and target over an interval; the compiler judges whether the body faces it.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Spreads the authored props into a literal facing condition record and reads no body or target pose.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionCondition.facing: Returns a finished-film facing condition tie between an actor and target over an interval; the compiler judges whether the body faces it. The public SDK test `packages/motions/src/primitives/entity/fixture/AutoMovieMotionCondition.test.ts` ("facing requires a body to keep its aim within the half angle over the interval") exercises `AutoMovieMotionCondition.facing` directly and asserts that facing requires a body to keep its aim within the half angle over the interval.
