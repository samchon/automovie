import type { IAutoMovieVector3 } from "@automovie/interface";

/**
 * A body's admitted footprint: its hull, radius and margin.
 */
export interface IPassageSearchHull {
  /**
   * The convex hull's points on the floor, counter-clockwise, y 0.
   */
  points: IAutoMovieVector3[];

  /**
   * The footprint's radius, metres.
   */
  radius: number;

  /**
   * The body's margin, metres.
   */
  margin: number;
}
