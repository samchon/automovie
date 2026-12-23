/**
 * Fit movement to the support of the current occurrence.
 *
 * @todo Waits for the engine's one evaluator with typed inputs, outputs and
 *   declared dependencies. Then ordinary channels of that evaluator replace
 *   this type.
 */
export interface IAutoMovieMotionLeggedMove {
  /** The legged movement law. */
  readonly type: "leggedMove";

  /** Id of the earlier legged timing command. */
  readonly timing: string;

  /** Name of the entity and support binding. */
  readonly support: string;
}
