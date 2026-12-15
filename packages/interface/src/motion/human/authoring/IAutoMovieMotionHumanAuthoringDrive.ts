import type { IAutoMovieMotionPropDrive } from "../../entity/prop/IAutoMovieMotionPropDrive";

/**
 * A prop articulation the performer drives
 * (`IAutoMovieMotionHumanActionPlan.drives`).
 */
export interface IAutoMovieMotionHumanAuthoringDrive
  extends IAutoMovieMotionPropDrive {
  /** The variant's tag. */
  type: "drive";
}
