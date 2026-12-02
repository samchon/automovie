import type { AutoMovieHumanLimb } from "./AutoMovieHumanLimb";
import type { IAutoMovieMotionHumanPreparedCurve } from "./IAutoMovieMotionHumanPreparedCurve";
import type { IAutoMovieMotionHumanPreparedJoint } from "./IAutoMovieMotionHumanPreparedJoint";

/**
 * What a posture's limb and digit goals close from, solved once on the placed,
 * composed act: the performance prepares it after every action is placed, so a
 * read solves nothing.
 */
export interface IAutoMovieMotionHumanPreparedFits {
  /** Each limb's solved fits, by rising start for one limb. */
  limbs: readonly IAutoMovieMotionHumanPreparedFits.ILimb[];

  /** The solved joints that no limb's closed form places: toes and digits. */
  joints: readonly IAutoMovieMotionHumanPreparedJoint[];
}

/** Companion contracts of {@link IAutoMovieMotionHumanPreparedFits}. */
export namespace IAutoMovieMotionHumanPreparedFits {
  /** A limb's fits over a stretch on one branch, about its goal's live frame. */
  export interface ILimb {
    /** The limb. */
    limb: AutoMovieHumanLimb;

    /** The stretch's first action second. */
    start: number;

    /** The stretch's last action second. */
    end: number;

    /** The bend branch, 0 or 1. */
    branch: number;

    /** The wrist's or ankle's place in its goal's frame, metres. */
    position: IAutoMovieMotionHumanPreparedCurve;

    /** Its rotation in that frame. */
    rotation: IAutoMovieMotionHumanPreparedCurve;

    /** The limb's swivel about the line from its root to its end, radians. */
    swivel: IAutoMovieMotionHumanPreparedCurve;

    /** The middle joint's twist, radians. */
    twist: IAutoMovieMotionHumanPreparedCurve;
  }
}
