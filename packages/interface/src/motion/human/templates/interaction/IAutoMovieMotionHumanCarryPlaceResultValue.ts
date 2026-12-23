import type { IAutoMovieVector3 } from "../../../../geometry/primitive/IAutoMovieVector3";

/**
 * The `IPlaceResult`.
 *
 * @todo Waits for the engine to play constraints between frames of any bodies.
 *   Then a declaration written with those general types replaces this template.
 */
export interface IAutoMovieMotionHumanCarryPlaceResultValue {
  /** Carrying contact point in world metres. */
  point: IAutoMovieVector3;
  /** Outward normal of the contacted surface in world coordinates. */
  normal: IAutoMovieVector3;
}
