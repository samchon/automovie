import type { IAutoMovieVector3 } from "@automovie/interface";

/**
 * An edge of a footprint: its corner and its run to the next.
 */
export interface IHumanObstacleEdge {
  /**
   * The corner.
   */
  p: IAutoMovieVector3;

  /**
   * The run along x, metres.
   */
  ex: number;

  /**
   * The run along z, metres.
   */
  ez: number;
}
