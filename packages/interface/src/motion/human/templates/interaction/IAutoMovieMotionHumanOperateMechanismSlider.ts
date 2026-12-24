import type { IAutoMovieMotionTarget } from "../../../target/IAutoMovieMotionTarget";

/**
 * The `kind: "slider"` variant of `Mechanism`.
 *
 * @todo Waits for the engine to play constraints between frames of any bodies.
 *   Then a declaration written with those general types replaces this template.
 */
export interface IAutoMovieMotionHumanOperateMechanismSlider {
  /** A drawer or slider moved along its axis. */
  kind: "slider";
  /** The handle, its normal along the slide toward the hand. */
  at: IAutoMovieMotionTarget;
  /** How far it travels, metres; positive pulls toward the hand. */
  travel: number;
}
