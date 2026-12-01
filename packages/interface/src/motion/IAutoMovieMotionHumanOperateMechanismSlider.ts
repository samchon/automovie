import type { IAutoMovieMotionTarget } from "./IAutoMovieMotionTarget";

/** The `kind: "slider"` variant of `Mechanism`. */
export interface IAutoMovieMotionHumanOperateMechanismSlider {
  /** A drawer or slider moved along its axis. */
  kind: "slider";
  /** The handle, its normal along the slide toward the hand. */
  at: IAutoMovieMotionTarget;
  /** How far it travels, metres; positive pulls toward the hand. */
  travel: number;
}
