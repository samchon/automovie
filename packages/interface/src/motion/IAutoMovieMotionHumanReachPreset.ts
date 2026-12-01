import type { IAutoMovieMotionHumanBend } from "./IAutoMovieMotionHumanBend";

/** A named bend preset (`IAutoMovieMotionHumanBend.Arm`). */
export interface IAutoMovieMotionHumanReachPreset {
  type: "preset";
  /** The preset. */
  preset: IAutoMovieMotionHumanBend.Arm;
}
