import type { IAutoMovieMotionPropMount } from "../../entity/prop/IAutoMovieMotionPropMount";

/**
 * A prop mounted on another prop's point
 * (`IAutoMovieMotionHumanActionPlan.mounts`).
 *
 * @todo Waits for the engine to play a declaration of joint tracks, contacts
 *   and constraints over any rig. Then that declaration replaces this type, and
 *   the name of an act is only its title.
 */
export interface IAutoMovieMotionHumanAuthoringMount
  extends IAutoMovieMotionPropMount {
  /** The variant's tag. */
  type: "mount";
}
