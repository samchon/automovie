import type { IAutoMovieMotionLaw } from "./IAutoMovieMotionLaw";

/**
 * Apply a domain law with its own typed operands.
 *
 * @todo Waits for the engine's one evaluator with typed inputs, outputs and
 *   declared dependencies. Then ordinary channels of that evaluator replace
 *   this type.
 */
export interface IAutoMovieMotionSolve {
  /** The operation to lower. */
  readonly type: "solve";

  /** Optional diagnostic label. Omission uses the command path. */
  readonly source?: string;

  /** The selected physical or kinematic operation. */
  readonly law: IAutoMovieMotionLaw;
}
