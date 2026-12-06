import type { IAutoMovieVector3 } from "@automovie/interface";

/**
 * The part of a connector route between two of its stops.
 */
export interface IConnectorSpan {
  /**
   * Authored route points from the first stop to the second, both included.
   */
  points: IAutoMovieVector3[];

  /**
   * 3D arc length between the stops, metres.
   */
  length: number;

  /**
   * Least usable width over the span, metres; Infinity when the connector
   * states no section.
   */
  width: number;

  /**
   * Least clear height over the span, metres; Infinity when the connector
   * states no section.
   */
  clearHeight: number;
}
