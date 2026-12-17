import type { IAutoMovieMotionHumanVariation } from "./IAutoMovieMotionHumanVariation";

/** The seconds by which a performer prepares a movement before it starts. */
export interface IAutoMovieMotionHumanQuantityAnticipation
  extends IAutoMovieMotionHumanVariation.IAnticipation {
  /** The variant's tag. */
  type: "anticipation";

  /** What prepares: the posture, or the gaze resting on the target. */
  of: "posture" | "gaze";
}
