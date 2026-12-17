/** A steady tempo. */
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
