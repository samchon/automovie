import type { IAutoMovieVector3 } from "../../../../geometry/primitive/IAutoMovieVector3";

/**
 * Points struck in order, with a rise between each one and the next, as a baton
 * or a stick rebounds from every beat.
 *
 * @todo Waits for the engine to play constraints between frames of any bodies.
 *   Then a declaration written with those general types replaces this template.
 */
export interface IAutoMovieMotionHumanTraceRebound {
  /** The variant's tag. */
  type: "rebound";

  /** The struck points, in shares of `size` along the frame's axes. */
  points: readonly IAutoMovieVector3[];

  /** Where the path comes from before the first point, in the same shares. */
  from: IAutoMovieVector3;

  /**
   * How far the path rises along the frame's +Y over the middle of two
   * consecutive points, in shares of `size`.
   *
   * @minimum 0
   */
  rise: number;

  /**
   * Metres of one share.
   *
   * @exclusiveMinimum 0
   */
  size: number;
}
