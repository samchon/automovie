/**
 * A reduced clock for composing existing outcomes without solving a new
 * time-dependent part. Only prepared parts and earlier slots can consume it.
 */
export interface IAutoMovieMotionHumanSummaryTiming {
  /** Use the realized end, event reader and optional variation uses. */
  readonly type: "summary";

  /**
   * Index in the binding's summaries.
   *
   * @minimum 0
   * @multipleOf 1
   */
  readonly index: number;
}
