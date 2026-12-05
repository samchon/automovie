import type { IAutoMovieVector3 } from "@automovie/interface";

/**
 * A point a route staged for a contact and the outward normal of the surface it
 * lies on.
 */
export interface ISupportTrajectoryStaged {
  /**
   * The point, world metres.
   */
  point: IAutoMovieVector3;

  /**
   * The surface's outward unit normal.
   */
  normal: IAutoMovieVector3;
}
