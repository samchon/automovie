import type { IAutoMovieMotionHumanGrip } from "../hand/IAutoMovieMotionHumanGrip";

/** The width of a held part across the hand that closes on it. */
export interface IAutoMovieMotionHumanPhasesGripWidth
  extends Pick<IAutoMovieMotionHumanGrip.IWidth, "target" | "side" | "mechanism"> {
  /** Measure the width across the grip. */
  type: "grip";
}
