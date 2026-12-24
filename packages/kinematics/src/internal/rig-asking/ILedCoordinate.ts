import type { AutoMovieGeometryRigRoomOperations } from "@automovie/geometry";

/** A coordinate whose value a coupling always gives. */
export interface ILedCoordinate {
  /** The coupling that gives it. */
  readonly coupling: AutoMovieGeometryRigRoomOperations.RigCoupling;

  /** Number of the coordinate. */
  readonly follower: number;

  /** Numbers of those that lead it. */
  readonly leaders: readonly number[];
}
