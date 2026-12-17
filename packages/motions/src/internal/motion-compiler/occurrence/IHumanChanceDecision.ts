import type { IAutoMovieMotionHumanVariation } from "@automovie/interface";

/** Whether a chance falls in one occurrence, and what it read to decide. */
export interface IHumanChanceDecision {
  /** Whether it happens. */
  readonly happens: boolean;

  /** The cited rate it read; none for a choice from a group. */
  readonly uses: readonly IAutoMovieMotionHumanVariation.IUse[];
}
