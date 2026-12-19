# src/primitives/entity/vehicle/AutoMovieMotionVehicle.ts#AutoMovieMotionVehicle.skid

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Returns a vehicle movement declaring a straight skid with zero chassis slip angle and locked rear wheels; the compiler simulates the skid.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Builds a literal slip record with angle zero and handbrake true from the authored slide fields and passes it to drive, without computing the path.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionVehicle.skid: Returns a vehicle movement declaring a straight skid with zero chassis slip angle and locked rear wheels; the compiler simulates the skid. The public SDK test `packages/motions/src/primitives/entity/vehicle/AutoMovieMotionVehicle.test.ts` ("drift countersteers through its slide while skid keeps the chassis straight") exercises `AutoMovieMotionVehicle.skid` directly and asserts that drift countersteers through its slide while skid keeps the chassis straight.
