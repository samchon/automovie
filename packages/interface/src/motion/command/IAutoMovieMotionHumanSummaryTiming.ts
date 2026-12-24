/**
 * A reduced clock for composing existing outcomes without solving a new
 * time-dependent part. Only prepared parts and earlier slots can consume it.
 *
 * @todo Waits for the engine's program that sets goals, begins and ends
 *   constraints, follows paths and applies forces. Then those operations over
 *   declared sites replace this operand.
 */
export interface IAutoMovieMotionHumanSummaryTiming {
  /** Use the realized end, event reader and optional variation uses. */
  readonly type: "summary";

  /** Earlier human command whose summary the compiler derives. */
  readonly command: string;
}
