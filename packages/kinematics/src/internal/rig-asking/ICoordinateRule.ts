import type { AutoMovieGeometryRigRoomOperations } from "@automovie/geometry";

/** How the value of one coordinate follows from others. */
export interface ICoordinateRule {
  readonly coordinate: number;
  /** The coordinates that it follows. */
  readonly leaders: readonly number[];
  /** What gives it its value. */
  readonly coupling: AutoMovieGeometryRigRoomOperations.RigCoupling;
  /** Whether it follows one coordinate alone, and that one no other. */
  readonly alone: boolean;
}
