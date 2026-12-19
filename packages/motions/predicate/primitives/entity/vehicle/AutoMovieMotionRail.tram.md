# src/primitives/entity/vehicle/AutoMovieMotionRail.ts#AutoMovieMotionRail.tram

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Returns an entity movement declaring a tram car spanning two track points along an authored path run; the compiler follows the path span.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Packs path, run, optional mount and the authored car.length as the span field into a literal path course, sampling no track point.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

The source function `AutoMovieMotionRail.tram` keeps its promise: Returns an entity movement declaring a tram car spanning two track points along an authored path run; the compiler follows the path span. The SDK test coverage in `packages/motions/src/primitives/entity/vehicle/AutoMovieMotionRail.test.ts` (a tram runs along its track to the asked distance and stops) exercises this function's declared outcome, its options and refusals, and the shared motion bounds of joint limits, clearance, continuity and determinism.
