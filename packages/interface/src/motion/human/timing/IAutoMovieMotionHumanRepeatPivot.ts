import type { IAutoMovieMotionFrameTarget } from "../../frame/IAutoMovieMotionFrameTarget";

/** A face swung about a joint and back onto a goal (a hammer). */
export interface IAutoMovieMotionHumanRepeatPivot {
  /** The variant's tag: `pivot`. */
  type: "pivot";
  /** Where the face lands each cycle. */
  goal: IAutoMovieMotionFrameTarget;
  /** The joint the swing turns about. */
  about: "wrist" | "elbow";
  /** How far it swings out, degrees. */
  angle: number;
}
