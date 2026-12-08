import {
  AutoMovieHumanoidBone,
  IAutoMovieJointAxes,
  IAutoMovieProfileBinding,
  IAutoMovieSkeleton,
  type IAutoMovieRestFrame,
} from "@automovie/interface";

export interface ICharacterizeRigProps {
  /**
   * Rig whose unchanged topology and ROM constrain correction.
   */
  skeleton: IAutoMovieSkeleton;
  binding: IAutoMovieProfileBinding | undefined;
  height: number;
  jointAxes: Partial<Record<AutoMovieHumanoidBone, IAutoMovieJointAxes>>;
  restFrames: Partial<Record<AutoMovieHumanoidBone, IAutoMovieRestFrame>>;
}
