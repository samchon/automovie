/**
 * A rising trot paced by a fixed stride time.
 *
 * @todo Waits for the engine to play constraints between frames of any bodies.
 *   Then a declaration written with those general types replaces this template.
 */
export interface IAutoMovieMotionHumanRidePostingPeriod {
  /** Discriminant of the fixed stride period. */
  type: "period";

  /**
   * The mount's stride time, seconds, positive.
   *
   * @exclusiveMinimum 0
   */
  period: number;

  /** Never present: a fixed period reads no cue track. */
  cue?: never;
}
