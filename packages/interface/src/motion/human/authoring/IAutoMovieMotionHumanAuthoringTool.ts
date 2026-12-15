import type { IAutoMovieMotionWieldedTool } from "../../entity/prop/IAutoMovieMotionWieldedTool";

/**
 * The tool the performer wields (`IAutoMovieMotionHumanActionPlan.wields`); an
 * act wields one at most.
 */
export interface IAutoMovieMotionHumanAuthoringTool
  extends IAutoMovieMotionWieldedTool {
  /** The variant's tag. */
  type: "tool";
}
