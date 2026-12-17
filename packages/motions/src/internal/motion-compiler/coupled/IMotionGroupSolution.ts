import type { IAutoMovieMotionHumanSequentialConvex } from "@automovie/interface";

import type { IMotionViolation } from "../terms/IMotionViolation";

/** Where a group solve stopped (`TrajOptResult`). */
export interface IMotionGroupSolution {
  /** How the solver ended. */
  readonly status: IAutoMovieMotionHumanSequentialConvex.Status;

  /** Each step's values of each member. */
  readonly values: readonly (readonly (readonly number[])[])[];

  /** The constraints still missed, in their own units; none when all are met. */
  readonly violations: readonly IMotionViolation[];
}
