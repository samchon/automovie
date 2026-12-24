import type {
  AutoMovieHumanoidBone,
  IAutoMovieJointAxes,
  IAutoMovieJointPose,
  IAutoMoviePose,
  IAutoMovieResolvedBones,
  IAutoMovieRestFrame,
} from "@automovie/interface";

export interface IDigitRig {
  jointAxes: Partial<Record<AutoMovieHumanoidBone, IAutoMovieJointAxes>>;
  restFrames: Partial<Record<AutoMovieHumanoidBone, IAutoMovieRestFrame>>;
  preparePose(
    pose: IAutoMoviePose,
  ): (
    edits: IAutoMovieJointPose[],
  ) => IAutoMovieResolvedBones;
}
