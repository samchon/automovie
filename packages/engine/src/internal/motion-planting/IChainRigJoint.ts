import type {
  AutoMovieClinicalAxis,
  IAutoMovieBone,
  IAutoMovieJointAxes,
  IAutoMovieJointPose,
  IAutoMovieJointRotationDomain,
  IAutoMovieQuaternion,
  IAutoMovieRestFrame,
} from "@automovie/interface";

/**
 * One chain joint's rig-only members, prepared with the rig.
 */
export interface IChainRigJoint {
  /**
   * The skeleton's record of the bone, when it has one.
   */
  record: IAutoMovieBone | undefined;

  /**
   * The bone's domain.
   */
  domain: IAutoMovieJointRotationDomain;

  /**
   * The bone's normalized clinical axes.
   */
  basis: IAutoMovieJointAxes;

  /**
   * The rest frame its composer was prepared on.
   */
  frame: IAutoMovieRestFrame | undefined;

  /**
   * The bone's record composer on that frame.
   */
  compose: (
    joint: Pick<IAutoMovieJointPose, AutoMovieClinicalAxis>,
  ) => IAutoMovieQuaternion;

  /**
   * The bone's ROM clamp.
   */
  clamp: (joint: IAutoMovieJointPose) => IAutoMovieJointPose;

  /**
   * The bone's ROM overshoot scorer.
   */
  overshoot: (
    joint: IAutoMovieJointPose,
    rotation?: IAutoMovieQuaternion,
  ) => number;

  /**
   * The bone's rotation-only overshoot scorer, or null.
   */
  rotatedOvershoot: ((rotation: IAutoMovieQuaternion) => number) | null;
}
