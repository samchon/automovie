import type { IAutoMovieMotionFrameTarget } from "../../frame/IAutoMovieMotionFrameTarget";

/**
 * A face swung about a joint and back onto a goal (a hammer).
 *
 * @todo Waits for the engine's schedule of instants with order and distance
 *   constraints and a law of time between them. Then that schedule, and a
 *   seeded distribution of any parameter, replace this type.
 */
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
