import type { IAutoMovieVector3 } from "../../../../geometry/primitive/IAutoMovieVector3";

/**
 * Points visited in order, metres in the path's frame (3-D).
 *
 * @todo Waits for the engine to play constraints between frames of any bodies.
 *   Then a declaration written with those general types replaces this template.
 */
export interface IAutoMovieMotionHumanTracePolyline {
  /** The variant's tag: `polyline`. */
  type: "polyline";
  /** The points, metres in the frame. */
  points: readonly IAutoMovieVector3[];
}
