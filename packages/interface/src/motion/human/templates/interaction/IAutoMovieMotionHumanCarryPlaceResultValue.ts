import type { IAutoMovieVector3 } from "../../../../geometry/primitive/IAutoMovieVector3";

/** The `IPlaceResult`. */
export interface IAutoMovieMotionHumanCarryPlaceResultValue {
  /** Carrying contact point in world metres. */
  point: IAutoMovieVector3;
  /** Outward normal of the contacted surface in world coordinates. */
  normal: IAutoMovieVector3;
}
