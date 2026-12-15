import type { IAutoMovieMotionHumanBend } from "../templates/interaction/IAutoMovieMotionHumanBend";

/** A named bend preset (`IAutoMovieMotionHumanBend.Arm`). */
export interface IAutoMovieMotionHumanReachPreset {
  /** The variant's tag: `preset`. */
  type: "preset";
  /** The preset. */
  preset: IAutoMovieMotionHumanBend.Arm;
}
