import type { IAutoMovieEnvironmentFinish } from "./IAutoMovieEnvironmentFinish";

/** The two rails of a track. */
export interface IAutoMovieEnvironmentRail {
  /**
   * Distance between the middles of the rails, metres, wider than one rail.
   *
   * @exclusiveMinimum 0
   */
  gauge: number;

  /**
   * Width of one rail, metres.
   *
   * @exclusiveMinimum 0
   */
  width: number;

  /**
   * Height of one rail below the path, metres.
   *
   * @exclusiveMinimum 0
   */
  height: number;

  /** Its faces. */
  finish: IAutoMovieEnvironmentFinish;
}
