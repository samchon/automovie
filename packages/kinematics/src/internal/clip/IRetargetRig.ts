import type {
  AutoMovieHumanoidBone,
  IAutoMovieHumanoidRigCharacterization,
  IAutoMovieJointPose,
  IAutoMoviePose,
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

export interface IRetargetRig {
  readonly description: IAutoMovieHumanoidRigCharacterization;
  readonly floor: number;
  readonly hips: number;
  frames(pose: IAutoMoviePose): Map<AutoMovieHumanoidBone, IAutoMovieRigidTransform>;
  joint(bone: AutoMovieHumanoidBone, rotation: IAutoMovieQuaternion): IAutoMovieJointPose;
  excess(joint: IAutoMovieJointPose): number;
}
