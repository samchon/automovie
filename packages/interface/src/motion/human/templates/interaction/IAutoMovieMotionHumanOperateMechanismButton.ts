import type { IAutoMovieMotionTarget } from "../../../target/IAutoMovieMotionTarget";

/** The `kind: "button"` variant of `Mechanism`. */
export interface IAutoMovieMotionHumanOperateMechanismButton {
  /** A push button or switch pressed along its axis. */
  kind: "button";
  /** The button's face, its normal pointing out. */
  at: IAutoMovieMotionTarget;
  /** How far it goes in, metres; the articulated target's travel when absent. */
  travel?: number;
}
