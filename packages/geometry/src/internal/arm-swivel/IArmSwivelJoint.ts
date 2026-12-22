import type {
  AutoMovieHumanoidBone,
  IAutoMovieJointAxes,
  IAutoMovieJointConstraint,
  IAutoMovieQuaternion,
  IAutoMovieRestFrame,
} from "@automovie/interface";

/** One joint of an arm, as the pose that is fitted reads its limits. */
export interface IArmSwivelJoint {
  /** The joint's bone. */
  readonly bone: AutoMovieHumanoidBone;

  /** The clinical axes of the joint. */
  readonly axes: IAutoMovieJointAxes;

  /** The clinical zero and sign of each axis. */
  readonly frame?: IAutoMovieRestFrame;

  /** The range of motion; null for an unlimited joint. */
  readonly constraint: IAutoMovieJointConstraint | null;

  /** The bone's rest rotation in its parent. */
  readonly rest: IAutoMovieQuaternion;
}
