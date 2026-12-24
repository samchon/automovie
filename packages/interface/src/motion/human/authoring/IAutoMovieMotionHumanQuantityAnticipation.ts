import type { IAutoMovieMotionHumanVariation } from "./IAutoMovieMotionHumanVariation";

/**
 * The seconds by which a performer prepares a movement before it starts.
 *
 * @todo Waits for the engine to play a declaration of joint tracks, contacts
 *   and constraints over any rig. Then that declaration replaces this type, and
 *   the name of an act is only its title.
 */
export interface IAutoMovieMotionHumanQuantityAnticipation
  extends IAutoMovieMotionHumanVariation.IAnticipation {
  /** The variant's tag. */
  type: "anticipation";

  /** What prepares: the posture, or the gaze resting on the target. */
  of: "posture" | "gaze";
}
