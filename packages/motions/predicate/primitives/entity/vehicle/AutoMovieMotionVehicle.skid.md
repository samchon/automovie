# src/primitives/entity/vehicle/AutoMovieMotionVehicle.ts#AutoMovieMotionVehicle.skid

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Returns a vehicle movement declaring a straight skid with zero chassis slip angle and locked rear wheels; the compiler simulates the skid.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Builds a literal slip record with angle zero and handbrake true from the authored slide fields and passes it to drive, without computing the path.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

The source function `AutoMovieMotionVehicle.skid` keeps its promise: Returns a vehicle movement declaring a straight skid with zero chassis slip angle and locked rear wheels; the compiler simulates the skid. No valid SDK test in the checkout currently exercises this function's own promise; it remains a reported test blocker.
