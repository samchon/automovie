/**
 * The slow drift of a body over its support.
 *
 * @todo Waits for the engine to play constraints between frames of any bodies.
 *   Then a declaration written with those general types replaces this template.
 */
export interface IAutoMovieMotionHumanIdleSway {
  /**
   * How many drifts to and fro come in a minute, on average.
   *
   * @exclusiveMinimum 0
   */
  readonly rate: number;

  /**
   * The greatest drift forward or back from the middle, metres.
   *
   * @minimum 0
   */
  readonly forward: number;

  /**
   * The greatest drift to either side of the middle, metres.
   *
   * @minimum 0
   */
  readonly sideways: number;
}
