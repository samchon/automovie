# src/primitives/entity/vehicle/AutoMovieMotionVehicle.ts#AutoMovieMotionVehicle.drive

## @evidence ../../../../../src/primitives/entity/vehicle/AutoMovieMotionVehicle.ts#AutoMovieMotionVehicle.drive

Motion primitive for driving, wheeling, riding or rowing a vehicle along a trajectory. It returns an `IAutoMovieMotionMovementVehicle` with the entity, its kinematic sheet and a `trajectory` guide holding the remaining authored fields.

It calls no function. No wheel, crank, hull or chassis motion results. `packages/motions/src/internal/motion-compiler/movement/prepareMovements.ts#prepareMovements` refuses `vehicle` movements.
