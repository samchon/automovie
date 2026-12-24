import type {
  AutoMovieHumanoidBone,
  IAutoMovieJointPose,
  IAutoMovieQuaternion,
  IAutoMovieResolvedJointAngles,
  IAutoMovieTrack,
} from "@automovie/interface";

export interface IAdoptedJoint {
  readonly bone: AutoMovieHumanoidBone;
  readonly track: IAutoMovieTrack;
  readonly inverse: IAutoMovieQuaternion;
  readonly angles: (
    rotation: IAutoMovieQuaternion,
  ) => IAutoMovieResolvedJointAngles;
  readonly rotation: (joint: IAutoMovieJointPose) => IAutoMovieQuaternion;
}
