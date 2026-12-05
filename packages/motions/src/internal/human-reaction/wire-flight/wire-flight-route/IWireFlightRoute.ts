import type { IAutoMovieVector3 } from "@automovie/interface";

/**
 * A route sampled by arc length.
 */
export interface IWireFlightRoute {
  /**
   * Each authored point's distance along the route, metres.
   */
  lengths: number[];

  /**
   * The route's whole length, metres.
   */
  total: number;

  /**
   * The point at a distance along the route, world metres.
   */
  at(distance: number): IAutoMovieVector3;
}
