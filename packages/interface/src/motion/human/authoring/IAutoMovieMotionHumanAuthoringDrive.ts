import type { IAutoMovieMotionPropDrive } from "../../entity/prop/IAutoMovieMotionPropDrive";

/**
 * A prop articulation the performer drives
 * (`IAutoMovieMotionHumanActionPlan.drives`).
 *
 * @todo Waits for the engine to play a declaration of joint tracks, contacts
 *   and constraints over any rig. Then that declaration replaces this type, and
 *   the name of an act is only its title.
 */
export interface IAutoMovieMotionHumanAuthoringDrive
  extends IAutoMovieMotionPropDrive {
  /** The variant's tag. */
  type: "drive";
}
