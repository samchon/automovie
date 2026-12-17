import type { IAutoMovieMotionHumanGrip } from "../hand/IAutoMovieMotionHumanGrip";

/** The width of a prop's affordance across the hand that closes on it. */
export interface IAutoMovieMotionHumanPhasesGripWidth
  extends Pick<IAutoMovieMotionHumanGrip.IWidth, "target" | "side"> {
  /** Measure the width across the grip. */
  type: "grip";
}
