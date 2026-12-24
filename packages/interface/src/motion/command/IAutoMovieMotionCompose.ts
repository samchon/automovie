import type { IAutoMovieMotionHumanComposition } from "./IAutoMovieMotionHumanComposition";

/**
 * Prepare a human composition at the selected occurrence.
 *
 * @todo Waits for the engine's one evaluator with typed inputs, outputs and
 *   declared dependencies. Then ordinary channels of that evaluator replace
 *   this type.
 */
export interface IAutoMovieMotionCompose {
  /** The operation to lower. */
  readonly type: "compose";

  /** Optional diagnostic label. Omission uses the command path. */
  readonly source?: string;

  /** Name of the action context and its bindings. */
  readonly input: string;

  /** Ordered body commands sharing one clock. */
  readonly law: IAutoMovieMotionHumanComposition<string, string>;
}
