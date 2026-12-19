# src/primitives/entity/vehicle/AutoMovieMotionVehicle.ts#AutoMovieMotionVehicle.handbrakeTurn

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Returns a vehicle movement declaring a handbrake-on slip through an authored chassis angle; the compiler solves the skidding yaw.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Attaches handbrake true to the authored slide record and forwards it to drive, computing no yaw rate.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionVehicle.handbrakeTurn: Returns a vehicle movement declaring a handbrake-on slip through an authored chassis angle; the compiler solves the skidding yaw. The public SDK test `packages/motions/src/primitives/entity/vehicle/AutoMovieMotionVehicle.test.ts` ("handbrakeTurn yaws the chassis through the authored angle") exercises `AutoMovieMotionVehicle.handbrakeTurn` directly and asserts that handbrakeTurn yaws the chassis through the authored angle.
