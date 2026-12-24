/**
 * An irregular small movement: how often it comes and how large it is.
 *
 * @todo Waits for the engine to play constraints between frames of any bodies.
 *   Then a declaration written with those general types replaces this template.
 */
export interface IAutoMovieMotionHumanIdleMovement {
  /**
   * How many come in a minute, on average.
   *
   * @exclusiveMinimum 0
   */
  readonly rate: number;

  /**
   * The greatest size one reaches to either side, in the unit its owner states.
   *
   * @exclusiveMinimum 0
   */
  readonly amplitude: number;
}
