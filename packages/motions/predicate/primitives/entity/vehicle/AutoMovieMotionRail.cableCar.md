# src/primitives/entity/vehicle/AutoMovieMotionRail.ts#AutoMovieMotionRail.cableCar

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Returns an entity movement declaring a cable carriage following a guide point along an authored cable path; the compiler moves it along the cable.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Spreads the trip's path, run and optional mount into a literal path course for the carriage entity, deriving no cable coordinates.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

The source function `AutoMovieMotionRail.cableCar` keeps its promise: Returns an entity movement declaring a cable carriage following a guide point along an authored cable path; the compiler moves it along the cable. No valid SDK test in the checkout currently exercises this function's own promise; it remains a reported test blocker.
