import type { IAutoMovieVector3 } from "../geometry/IAutoMovieVector3";

/** Points visited in order, metres in the path's frame (3-D). */
export interface IAutoMovieMotionHumanTracePolyline {
  type: "polyline";
  /** The points, metres in the frame. */
  points: readonly IAutoMovieVector3[];
}
