import type { IAutoMovieMotionFrameTargetSite } from "./IAutoMovieMotionFrameTargetSite";

/** A button passed through its opening or out of it. */
export interface IAutoMovieMotionHumanHandFastenButton {
  /** The variant's tag. */
  type: "button";

  /** The button's face. */
  button: IAutoMovieMotionFrameTargetSite;

  /** The opening, its +Y out of the cloth toward the hand. */
  opening: IAutoMovieMotionFrameTargetSite;
}
