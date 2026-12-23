import type { IAutoMovieEnvironmentFinish } from "./IAutoMovieEnvironmentFinish";

/**
 * The two rails of a track.
 *
 * @todo Waits for the engine to drive the joints of any model by a schedule of
 *   targets. Then a jointed model with its schedule replaces this type.
 */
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

  /**
   * Straight lengths drawn from each point of the path to the next.
   *
   * @type uint32
   * @minimum 1
   */
  segments: number;

  /** Its faces. */
  finish: IAutoMovieEnvironmentFinish;
}
