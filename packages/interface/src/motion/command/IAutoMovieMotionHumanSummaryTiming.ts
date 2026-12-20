/**
 * A reduced clock for composing existing outcomes without solving a new
 * time-dependent part. Only prepared parts and earlier slots can consume it.
 */
export interface IAutoMovieMotionHumanSummaryTiming {
  /** Use the realized end, event reader and optional variation uses. */
  readonly type: "summary";

  /** Earlier human command whose summary the compiler derives. */
  readonly command: string;
}
