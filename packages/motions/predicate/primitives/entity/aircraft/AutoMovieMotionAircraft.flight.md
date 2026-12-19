# src/primitives/entity/aircraft/AutoMovieMotionAircraft.ts#AutoMovieMotionAircraft.flight

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Returns an entity movement declaring the flight course and optional propeller rate travel; the compiler plans flight legs and engine transitions.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Wraps the props course and calls declarePropeller, which only selects cited PROPELLER_SPEEDS values for stated legs without reading or solving aircraft pose.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

The source function `AutoMovieMotionAircraft.flight` keeps its promise: Returns an entity movement declaring the flight course and optional propeller rate travel; the compiler plans flight legs and engine transitions. The SDK test coverage in `packages/motions/src/primitives/entity/aircraft/AutoMovieMotionAircraft.test.ts` (the flight takes the stock aircraft archetype off the runway) exercises this function's declared outcome, its options and refusals, and the shared motion bounds of joint limits, clearance, continuity and determinism.
