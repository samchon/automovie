import type { IAutoMovieMotionPropWear } from "../../entity/prop/IAutoMovieMotionPropWear";

/** A prop worn on a body (`IAutoMovieMotionHumanActionPlan.wears`). */
export interface IAutoMovieMotionHumanAuthoringWear
  extends IAutoMovieMotionPropWear {
  /** The variant's tag. */
  type: "wear";
}
