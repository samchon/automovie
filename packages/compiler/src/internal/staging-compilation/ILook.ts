import type { AutoMovieKinematicsBaseChecking, AutoMovieKinematicsClearanceMeasuring } from "@automovie/kinematics";

/** A test of the movement with what it was asked of, so that the next one can begin at it. */
export interface ILook extends AutoMovieKinematicsBaseChecking.ILast {
  /** The distances that it heard, with the movement that they were read from. */
  readonly distances: AutoMovieKinematicsClearanceMeasuring.ILast;
}
