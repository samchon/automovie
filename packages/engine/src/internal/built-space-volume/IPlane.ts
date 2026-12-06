import type { IAutoMovieVector3 } from "@automovie/interface";

/**
 * A half-space `dot(normal, point) <= offset`.
 */
export interface IPlane {
  /**
   * Outward normal; unit length once read through unitPlane.
   */
  normal: IAutoMovieVector3;

  /**
   * Offset along the normal, scaled with it.
   */
  offset: number;
}
