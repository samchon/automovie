# src/primitives/entity/vehicle/AutoMovieMotionRail.ts#AutoMovieMotionRail.cableCar

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Returns an entity movement declaring a cable carriage following a guide point along an authored cable path; the compiler moves it along the cable.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Spreads the trip's path, run and optional mount into a literal path course for the carriage entity, deriving no cable coordinates.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionRail.cableCar: Returns an entity movement declaring a cable carriage following a guide point along an authored cable path; the compiler moves it along the cable. The public SDK test `packages/motions/src/primitives/entity/vehicle/AutoMovieMotionRail.test.ts` ("a cable car follows its guide path over the run") exercises `AutoMovieMotionRail.cableCar` directly and asserts that a cable car follows its guide path over the run.
