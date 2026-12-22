import type {
  IAutoMovieJointPose,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

/** A thumb and an index finger that meet pad to pad. */
export interface IPinch {
  readonly index: readonly IAutoMovieJointPose[];
  readonly thumb: readonly IAutoMovieJointPose[];
  /** Where they meet in the hand, +Y out of the index finger's pad and +Z along that finger's end. */
  readonly socket: IAutoMovieRigidTransform;
}
