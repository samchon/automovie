import type { IAutoMovieVector3 } from "../../../geometry/primitive/IAutoMovieVector3";

/** A pivot at an explicit point of the foot. */
export interface IAutoMovieMotionHumanFootPivotOffset {
  /** Discriminant of the explicit pivot. */
  type: "offset";

  /** The pivot in the foot's rest frame relative to its ankle, metres. */
  offset: IAutoMovieVector3;

  /** Never present: an explicit pivot names no socket. */
  socket?: never;
}
