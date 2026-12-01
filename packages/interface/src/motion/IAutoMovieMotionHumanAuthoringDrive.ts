import type { IAutoMovieMotionPropDrive } from "./IAutoMovieMotionPropDrive";

/**
 * A prop articulation the performer drives
 * (`IAutoMovieMotionHumanActionPlan.drives`).
 */
export interface IAutoMovieMotionHumanAuthoringDrive
  extends IAutoMovieMotionPropDrive {
  /** The variant's tag. */
  type: "drive";
}
