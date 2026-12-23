import type {
  AutoMovieHumanLimb,
  IAutoMovieHumanLimbGoal,
  IAutoMovieJointPose,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

export interface ITravelPose {
  readonly root: IAutoMovieRigidTransform;
  readonly velocity: IAutoMovieVector3 | null;
  readonly angularVelocity: IAutoMovieVector3;
  readonly joints: readonly IAutoMovieJointPose[];
  /** The share of the stated abduction of the upper arms over the entered one. All of it when absent. */
  readonly carried?: number;
  readonly limbs: Partial<Record<AutoMovieHumanLimb, IAutoMovieHumanLimbGoal>>;
}
