/**
 * A steady tempo.
 *
 * @todo Waits for the engine's schedule of instants with order and distance
 *   constraints and a law of time between them. Then that schedule, and a
 *   seeded distribution of any parameter, replace this type.
 */
export interface IAutoMovieMotionHumanPhasesTempo {
  /** The variant's tag. */
  type: "tempo";

  /**
   * Beats per minute, positive.
   *
   * @exclusiveMinimum 0
   */
  bpm: number;

  /**
   * The first beat, in seconds from the action's start, or one whole interval
   * after it with `interval`; 0 when absent.
   */
  offset?: number | "interval";
}
