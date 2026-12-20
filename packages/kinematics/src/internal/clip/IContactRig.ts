import type {
  AutoMovieHumanoidBone,
  IAutoMovieJointAxes,
  IAutoMovieRestFrame,
  IAutoMovieSkeleton,
} from "@automovie/interface";

/** The target rig a contact is solved on, with its clinical tables. */
export interface IContactRig {
  skeleton: IAutoMovieSkeleton;
  jointAxes: Partial<Record<AutoMovieHumanoidBone, IAutoMovieJointAxes>>;
  restFrames: Partial<Record<AutoMovieHumanoidBone, IAutoMovieRestFrame>>;
}
