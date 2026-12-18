# src/primitives/entity/vehicle/AutoMovieMotionVehicle.ts#AutoMovieMotionVehicle.handbrakeTurn

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Returns a vehicle movement declaring a handbrake-on slip through an authored chassis angle; the compiler solves the skidding yaw.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Attaches handbrake true to the authored slide record and forwards it to drive, computing no yaw rate.
