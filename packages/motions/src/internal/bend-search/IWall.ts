import type { IAutoMovieVector3 } from "@automovie/interface";

/**
 * A trunk or leg part the forearm's twist test reads.
 */
export interface IWall {
  /**
   * Its index in the placement.
   */
  index: number;

  /**
   * Its bounding sphere's centre, world metres.
   */
  centre: IAutoMovieVector3;

  /**
   * Its bounding sphere's radius, metres.
   */
  radius: number;
}
