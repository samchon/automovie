import type { IAutoMovieVector3 } from "@automovie/interface";

/**
 * A flight's route: its points, their running lengths and its heading.
 */
export interface IWireFlightPath {
  /**
   * The start, the waypoints and the end.
   */
  points: IAutoMovieVector3[];

  /**
   * Each point's distance along the route, metres.
   */
  lengths: number[];

  /**
   * The route's whole length, metres; zero for a hover.
   */
  total: number;

  /**
   * The start-to-end displacement, metres.
   */
  travel: IAutoMovieVector3;

  /**
   * The heading along the level travel, the entry's when it rises straight,
   * degrees.
   */
  heading: number;

  /**
   * The point at a distance along the route, world metres.
   */
  at(distance: number): IAutoMovieVector3;
}
