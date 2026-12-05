import type { IAutoMovieVector3 } from "@automovie/interface";

/**
 * The terminal bar at a share of a swing, before its lift.
 */
export interface IQuadrupedPoleSwingBar {
  /**
   * The endpoint on the ground beneath it, world metres.
   */
  ground: IAutoMovieVector3;
  /**
   * The bar's axis from the endpoint to the fetlock, world metres.
   */
  axis: IAutoMovieVector3;
}
