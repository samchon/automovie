import type { IAutoMovieVector3 } from "../../../../geometry/primitive/IAutoMovieVector3";

/** Points visited in order, metres in the path's frame (3-D). */
export interface IAutoMovieMotionHumanTracePolyline {
  /** The variant's tag: `polyline`. */
  type: "polyline";
  /** The points, metres in the frame. */
  points: readonly IAutoMovieVector3[];
}
