import type { IAutoMovieMotionPropWear } from "../../entity/prop/IAutoMovieMotionPropWear";

/**
 * A prop worn on a body (`IAutoMovieMotionHumanActionPlan.wears`).
 *
 * @todo Waits for the engine to play a declaration of joint tracks, contacts
 *   and constraints over any rig. Then that declaration replaces this type, and
 *   the name of an act is only its title.
 */
export interface IAutoMovieMotionHumanAuthoringWear
  extends IAutoMovieMotionPropWear {
  /** The variant's tag. */
  type: "wear";
}
