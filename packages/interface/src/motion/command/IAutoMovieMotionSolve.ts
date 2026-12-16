import type { IAutoMovieMotionLaw } from "./IAutoMovieMotionLaw";

/** Apply a domain law with its own typed operands. */
export interface IAutoMovieMotionSolve {
  /** The operation to lower. */
  readonly type: "solve";

  /** Authored location for this command and its diagnostics. */
  readonly source: string;

  /** The selected physical or kinematic operation. */
  readonly law: IAutoMovieMotionLaw;
}
