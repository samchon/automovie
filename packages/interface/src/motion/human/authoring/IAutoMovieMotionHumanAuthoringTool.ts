import type { IAutoMovieMotionWieldedTool } from "../../entity/prop/IAutoMovieMotionWieldedTool";

/**
 * The tool the performer wields (`IAutoMovieMotionHumanActionPlan.wields`); an
 * act wields one at most.
 *
 * @todo Waits for the engine to play a declaration of joint tracks, contacts
 *   and constraints over any rig. Then that declaration replaces this type, and
 *   the name of an act is only its title.
 */
export interface IAutoMovieMotionHumanAuthoringTool
  extends IAutoMovieMotionWieldedTool {
  /** The variant's tag. */
  type: "tool";
}
