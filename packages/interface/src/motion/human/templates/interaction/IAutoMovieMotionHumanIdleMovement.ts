/** An irregular small movement: how often it comes and how large it is. */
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
