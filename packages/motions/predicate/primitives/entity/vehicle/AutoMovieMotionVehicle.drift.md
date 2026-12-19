# src/primitives/entity/vehicle/AutoMovieMotionVehicle.ts#AutoMovieMotionVehicle.drift

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Returns a vehicle movement declaring a trajectory guide with one handbrake-off slip; the compiler solves the countersteered slide.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Wraps the authored slide into a single slip record with handbrake false and forwards it to drive, without computing countersteer.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

The source function `AutoMovieMotionVehicle.drift` keeps its promise: Returns a vehicle movement declaring a trajectory guide with one handbrake-off slip; the compiler solves the countersteered slide. No valid SDK test in the checkout currently exercises this function's own promise; it remains a reported test blocker.
