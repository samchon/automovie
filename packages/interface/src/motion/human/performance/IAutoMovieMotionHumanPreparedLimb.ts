import type { IAutoMovieRigidTransform } from "../../../geometry/primitive/IAutoMovieRigidTransform";
import type { IAutoMovieVector3 } from "../../../geometry/primitive/IAutoMovieVector3";
import type { AutoMovieHumanoidBone } from "../../../skeleton/AutoMovieHumanoidBone";
import type { AutoMovieHumanLimb } from "../body/AutoMovieHumanLimb";
import type { IAutoMovieMotionHumanPreparedCurve } from "./IAutoMovieMotionHumanPreparedCurve";
import type { IAutoMovieMotionHumanPreparedTrackBase } from "./IAutoMovieMotionHumanPreparedTrackBase";

/**
 * A hand's or foot's place in a live frame, with its limb's swivel and twist.
 * The evaluator closes the limb on it in closed form.
 *
 * @todo Waits for the engine's schedule of instants with order and distance
 *   constraints and a law of time between them. Then that schedule, and a
 *   seeded distribution of any parameter, replace this type.
 */
export interface IAutoMovieMotionHumanPreparedLimb
  extends IAutoMovieMotionHumanPreparedTrackBase {
  /** The variant's tag. */
  type: "limb";

  /** The limb. */
  limb: AutoMovieHumanLimb;

  /** Refit the same support under a trunk change without releasing it. */
  retainsSupport?: true;

  /** The input's name. Omission means world space. See also `inputFollow`. */
  input?: string;

  /** Carry the world-space path by a weighted change from the input's entry frame. */
  inputFollow?: IAutoMovieMotionHumanPreparedLimb.IInputFollow;

  /**
   * The performer's own bone whose frame it is expressed in, read below the
   * limb as the body stands; never a bone of the limb itself. It excludes
   * `input`.
   */
  on?: AutoMovieHumanoidBone;

  /** The wrist's or ankle's place, metres, width 3. */
  position: IAutoMovieMotionHumanPreparedCurve;

  /**
   * A fixed point in the wrist or ankle frame that `position` places, in
   * metres. Omission places the wrist or ankle origin.
   */
  pivot?: IAutoMovieVector3;

  /** The hand's or foot's rotation, width 4. */
  rotation: IAutoMovieMotionHumanPreparedCurve;

  /**
   * The admitted local wrist angles in clinical degrees, width 3, for a hand
   * whose world attitude is a preference. Omission closes the hand on `rotation`.
   */
  wrist?: IAutoMovieMotionHumanPreparedCurve;

  /** The elbow's or knee's angle about the limb's line, radians, width 1. */
  swivel: IAutoMovieMotionHumanPreparedCurve;

  /** The forearm's or shank's twist, radians, width 1. */
  twist: IAutoMovieMotionHumanPreparedCurve;
}

/** Related types of {@link IAutoMovieMotionHumanPreparedLimb}. */
export namespace IAutoMovieMotionHumanPreparedLimb {
  /** The reference and prepared gain of the live wrist correction. */
  export interface IInputFollow {
    /** The input's world frame when the limb path was prepared. */
    reference: IAutoMovieRigidTransform;

    /** The share of live correction by action second, width 1. */
    weight: IAutoMovieMotionHumanPreparedCurve;
  }
}
