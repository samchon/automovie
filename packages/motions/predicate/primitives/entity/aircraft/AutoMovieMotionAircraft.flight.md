# src/primitives/entity/aircraft/AutoMovieMotionAircraft.ts#AutoMovieMotionAircraft.flight

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Returns an entity movement declaring the flight course and optional propeller rate travel; the compiler plans flight legs and engine transitions.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Function `AutoMovieMotionAircraft.flight` returns a `{ type: "entity", course: { type: "flight", ... } }` declaration with an optional `+Z`-axis `rate` travel entry; takeoff roll, climb leg timing and propeller rate integration belong to the compiler.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionAircraft.flight: Returns an entity movement declaring the flight course and optional propeller rate travel; the compiler plans flight legs and engine transitions. The public SDK test `packages/motions/src/primitives/entity/aircraft/AutoMovieMotionAircraft.test.ts` ("the flight takes the stock aircraft archetype off the runway") exercises `AutoMovieMotionAircraft.flight` directly and asserts that the flight takes the stock aircraft archetype off the runway.
