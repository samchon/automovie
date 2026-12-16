import type { IAutoMovieMotionOperand } from "./IAutoMovieMotionOperand";

/** Admit a scalar against an inclusive range. */
export interface IAutoMovieMotionCheck {
  /** The operation to lower. */
  readonly type: "check";

  /** Authored location for this command and its diagnostics. */
  readonly source: string;

  /** Value to check before continuing. */
  readonly input: IAutoMovieMotionOperand;

  /** Inclusive lower bound. */
  readonly minimum: number;

  /** Inclusive upper bound. */
  readonly maximum: number;
}
