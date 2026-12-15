import type { AutoMovieHumanSide } from "../../../human/anatomy/AutoMovieHumanSide";
import type { IAutoMovieMotionTargetPoint } from "../../target/IAutoMovieMotionTargetPoint";
import type { IAutoMovieMotionTargetProp } from "../../entity/prop/IAutoMovieMotionTargetProp";

/**
 * Contacts for a grounded step vault. The named hand and opposite foot support
 * the crossing while the foot on the hand's side passes between them. The
 * supporting foot then follows to the exit. Give fixed targets with enough room
 * for the ordinary support-sequence swing.
 */
export interface IAutoMovieMotionHumanStepVault {
  /** The supporting hand. The foot on this same side crosses first. */
  hand: AutoMovieHumanSide;

  /** Foot contacts on the approach side. */
  entry: IAutoMovieMotionHumanStepVault.IFeet;

  /** The fixed support for the selected palm. */
  palm: IAutoMovieMotionHumanStepVault.ITarget;

  /** The fixed support for the opposite foot while the first foot crosses. */
  step: IAutoMovieMotionHumanStepVault.ITarget;

  /** Foot contacts on the exit side. */
  exit: IAutoMovieMotionHumanStepVault.IFeet;
}

/** Targets on the fixed surfaces that support a step vault. */
export namespace IAutoMovieMotionHumanStepVault {
  /**
   * A fixed prop's named contact or a fixed point in metres in the indicated
   * frame. The support action resolves it at entry.
   */
  export type ITarget =
    | IAutoMovieMotionTargetProp
    | IAutoMovieMotionTargetPoint;

  /** The pair of places where the feet bear at one end of the crossing. */
  export interface IFeet {
    /** Where the left foot bears. */
    left: IAutoMovieMotionHumanStepVault.ITarget;

    /** Where the right foot bears. */
    right: IAutoMovieMotionHumanStepVault.ITarget;
  }
}
