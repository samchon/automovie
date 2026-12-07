import type {
  AutoMovieHumanLimb,
  AutoMovieHumanoidBone,
  IAutoMovieHumanLimbGoal,
  IAutoMovieHumanLimbReference,
  IAutoMovieMotionHumanPosture,
} from "@automovie/interface";

/**
 * A limb a support can hold by its hand or foot and the bones defining its fit.
 */
export interface IPrepareSupportHeldFramesLimb {
  /**
   * The limb goal's name.
   */
  limb: AutoMovieHumanLimb;

  /**
   * Whether it is a leg.
   */
  foot: boolean;

  /**
   * The wrist's or ankle's bone.
   */
  end: AutoMovieHumanoidBone;

  /**
   * That bone's index.
   */
  endAt: number;

  /**
   * The elbow's or knee's bone.
   */
  middle: AutoMovieHumanoidBone;

  /**
   * That bone's index.
   */
  middleAt: number;

  /**
   * The limb's upper and lower bone angles in a key posture, degrees.
   */
  reference: (
    posture: IAutoMovieMotionHumanPosture,
  ) => IAutoMovieHumanLimbReference;

  /**
   * A posture's limbs with the limb's goal.
   */
  written: (
    limbs: IAutoMovieMotionHumanPosture["limbs"],
    goal: IAutoMovieHumanLimbGoal,
  ) => IAutoMovieMotionHumanPosture["limbs"];
}
