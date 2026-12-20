import type {
  AutoMovieHumanoidBone,
  IAutoMovieHumanoidRigCharacterization,
  IAutoMovieJointPose,
  IAutoMoviePose,
  IAutoMovieConstraintError,
  IAutoMovieSkeletonTopology,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

export interface IRetargetRig {
  readonly description: IAutoMovieHumanoidRigCharacterization;
  readonly floor: number;
  readonly hips: number;
  frames(pose: IAutoMoviePose): Map<AutoMovieHumanoidBone, IAutoMovieRigidTransform>;
  readonly topology: IAutoMovieSkeletonTopology;
  fold(joints: IAutoMovieJointPose[]): IAutoMovieJointPose[];
  admit(joint: IAutoMovieJointPose, path: string, errors: IAutoMovieConstraintError[]): void;
}
