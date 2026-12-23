import type { IAutoMovieMotionTarget } from "../../../target/IAutoMovieMotionTarget";

/**
 * The `kind: "knob"` variant of `Mechanism`.
 *
 * @todo Waits for the engine to play constraints between frames of any bodies.
 *   Then a declaration written with those general types replaces this template.
 */
export interface IAutoMovieMotionHumanOperateMechanismKnob {
  /** A knob, lid, tap or dial turned about its axis. */
  kind: "knob";
  /** The knob's centre, its normal along the axis toward the hand. */
  at: IAutoMovieMotionTarget;
  /** How far it turns, degrees; positive clockwise as the hand sees it. */
  turn: number;
}
