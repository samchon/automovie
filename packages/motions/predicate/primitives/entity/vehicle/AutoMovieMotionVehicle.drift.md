# src/primitives/entity/vehicle/AutoMovieMotionVehicle.ts#AutoMovieMotionVehicle.drift

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Returns a vehicle movement declaring a trajectory guide with one handbrake-off slip; the compiler solves the countersteered slide.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Wraps the authored slide into a single slip record with handbrake false and forwards it to drive, without computing countersteer.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionVehicle.drift: Returns a vehicle movement declaring a trajectory guide with one handbrake-off slip; the compiler solves the countersteered slide. The public SDK test `packages/motions/src/primitives/entity/vehicle/AutoMovieMotionVehicle.test.ts` ("drift countersteers through its slide while skid keeps the chassis straight") exercises `AutoMovieMotionVehicle.drift` directly and asserts that drift countersteers through its slide while skid keeps the chassis straight.
