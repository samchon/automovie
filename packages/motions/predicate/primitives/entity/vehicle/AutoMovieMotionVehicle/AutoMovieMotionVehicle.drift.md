# src/primitives/entity/vehicle/AutoMovieMotionVehicle.ts#AutoMovieMotionVehicle.drift

## @evidence ../../../../../src/primitives/entity/vehicle/AutoMovieMotionVehicle.ts#AutoMovieMotionVehicle.drift

Motion primitive for a countersteered slide with rolling rear wheels. It adds one slip to the drive: the authored stations, angle and tyre data with the handbrake released.

It calls `packages/motions/src/primitives/entity/vehicle/AutoMovieMotionVehicle.ts#AutoMovieMotionVehicle.drive`, which builds the vehicle declaration. The slide has no resolved steering angles. `packages/motions/src/internal/motion-compiler/movement/prepareMovements.ts#prepareMovements` refuses `vehicle` movements.
