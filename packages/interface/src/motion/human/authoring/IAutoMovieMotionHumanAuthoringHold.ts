import type { IAutoMovieMotionPropHold } from "../../entity/prop/IAutoMovieMotionPropHold";

/**
 * A hand's hold on a prop that a part attaches
 * (`IAutoMovieMotionHumanActionPlan.holds`).
 */
export interface IAutoMovieMotionHumanAuthoringHold
  extends IAutoMovieMotionPropHold {
  /** The variant's tag. */
  type: "hold";
}
