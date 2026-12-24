import type { IAutoMovieMotionPropHold } from "../../entity/prop/IAutoMovieMotionPropHold";

/**
 * A hand's hold on a prop that a part attaches
 * (`IAutoMovieMotionHumanActionPlan.holds`).
 *
 * @todo Waits for the engine to play a declaration of joint tracks, contacts
 *   and constraints over any rig. Then that declaration replaces this type, and
 *   the name of an act is only its title.
 */
export interface IAutoMovieMotionHumanAuthoringHold
  extends IAutoMovieMotionPropHold {
  /** The variant's tag. */
  type: "hold";
}
