import type { IAutoMovieMotionChain } from "@automovie/interface";

/**
 * What a solve reads of one goal.
 */
export type IGoal = Pick<IAutoMovieMotionChain.IReach, "parent" | "target" | "pole">;
