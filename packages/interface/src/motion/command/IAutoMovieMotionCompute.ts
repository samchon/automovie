import type { IAutoMovieMotionOperand } from "./IAutoMovieMotionOperand";

/** A pure binary calculation on dimensionless operands. */
export interface IAutoMovieMotionCompute {
  /** The operation to lower. */
  readonly type: "compute";

  /** Authored location for this command and its diagnostics. */
  readonly source: string;

  /** Preserve this operator and its operand grouping. */
  readonly operator: "add" | "multiply";

  /** First input. */
  readonly left: IAutoMovieMotionOperand;

  /** Second input. */
  readonly right: IAutoMovieMotionOperand;
}
