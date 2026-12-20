import type { IAutoMovieRigidTransform } from "@automovie/interface";

/** An arc-distance lookup in the path owner's coordinates. */
export interface IAutoMovieKinematicsPath {
  /** Sum of the measured chord lengths in metres. */
  readonly length: number;
  /** Clamp to both ends. Local +Z follows the tangent and +Y carries the bank. */
  at(distance: number): IAutoMovieRigidTransform;
}
