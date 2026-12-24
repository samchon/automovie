import type { IAutoMovieEnvironmentFinish } from "./IAutoMovieEnvironmentFinish";

/**
 * A level slab before a stop, at the height of the car's edge. Stops that state the
 * same slab at the same place share it, as the start and the end of a loop do.
 */
export interface IAutoMovieEnvironmentCarrierLanding {
  /**
   * Size along the car's edge about its middle, metres, and never shorter than the
   * edge. Absent, it is as wide as the casing, or as the edge without one.
   *
   * @exclusiveMinimum 0
   */
  length?: number;

  /**
   * Size away from the car, metres.
   *
   * @exclusiveMinimum 0
   */
  depth: number;

  /**
   * Size down from its face, metres.
   *
   * @exclusiveMinimum 0
   */
  thickness: number;

  /** Its faces. */
  finish: IAutoMovieEnvironmentFinish;
}
