# src/primitives/entity/aircraft/AutoMovieMotionAircraft.ts#AutoMovieMotionAircraft.flight

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Returns an entity movement declaring the flight course and optional propeller rate travel; the compiler plans flight legs and engine transitions.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

The declaration carries the model reference, course and optional shaft rates. The compiler integrates the rates and resolves leg times.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionAircraft.flight: Returns an entity movement declaring the flight course and optional propeller rate travel; the compiler plans flight legs and engine transitions. The public SDK test `packages/motions/src/primitives/entity/aircraft/AutoMovieMotionAircraft.test.ts` ("the flight takes the stock aircraft archetype off the runway") exercises `AutoMovieMotionAircraft.flight` directly and asserts that the flight takes the stock aircraft archetype off the runway.
