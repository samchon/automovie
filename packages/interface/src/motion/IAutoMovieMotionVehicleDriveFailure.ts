import type { IAutoMovieMotionTrajectoryFailure } from "./IAutoMovieMotionTrajectoryFailure";

/**
 * A ride the vehicle cannot make: a bend tighter than its lock, a lean past
 * its limit, a curvature step its steering cannot follow, a reversed leg its
 * chain cannot pedal, or a sheet whose links the rig lacks. Its fields are
 * the trajectory's failure's, so an author fixes either the same way.
 */
export type IAutoMovieMotionVehicleDriveFailure =
  IAutoMovieMotionTrajectoryFailure;
