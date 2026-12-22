import type {
  IAutoMovieJointPose,
  IAutoMovieQuaternion,
  IAutoMovieResolvedBones,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

/** One pose input for evaluating world-aligned articulated screw axes. */
export interface IArticulatedJacobianPoseInput {
  readonly root?: IAutoMovieRigidTransform;
  /** Set true when `bones` are expressed in the root-local frame rather than world. */
  readonly bonesInRootFrame?: boolean;
  readonly joints: readonly IAutoMovieJointPose[];
  readonly bones: IAutoMovieResolvedBones;
  readonly facing?: IAutoMovieQuaternion;
  readonly propFrame?: IAutoMovieRigidTransform;
}
