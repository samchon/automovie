/**
 * Prepare gait timing for one or more movement and footfall consumers.
 *
 * @todo Waits for the engine's one evaluator with typed inputs, outputs and
 *   declared dependencies. Then ordinary channels of that evaluator replace
 *   this type.
 */
export interface IAutoMovieMotionLeggedTiming {
  /** The gait timing law. */
  readonly type: "leggedTiming";

  /** Name of the immutable timing binding. */
  readonly timing: string;
}
