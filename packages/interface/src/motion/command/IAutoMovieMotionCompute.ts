import type { IAutoMovieMotionOperand } from "./IAutoMovieMotionOperand";

/**
 * A pure binary calculation on dimensionless operands.
 *
 * @todo Waits for the compiler to evaluate numeric expressions with units over
 *   declared parameters. Then those expressions replace this type.
 */
export interface IAutoMovieMotionCompute {
  /** The operation to lower. */
  readonly type: "compute";

  /** Optional diagnostic label. Omission uses the command path. */
  readonly source?: string;

  /** Preserve this operator and its operand grouping. */
  readonly operator: "add" | "multiply";

  /** First input. */
  readonly left: IAutoMovieMotionOperand;

  /** Second input. */
  readonly right: IAutoMovieMotionOperand;
}
