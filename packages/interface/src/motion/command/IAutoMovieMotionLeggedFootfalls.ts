/**
 * Request the ordered plant and lift timings of an earlier gait plan.
 *
 * @todo Waits for the engine's one evaluator with typed inputs, outputs and
 *   declared dependencies. Then ordinary channels of that evaluator replace
 *   this type.
 */
export interface IAutoMovieMotionLeggedFootfalls {
  /** The footfall projection. */
  readonly type: "leggedFootfalls";

  /** Id of the earlier legged timing command. */
  readonly timing: string;
}
