import type {
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanBodyFitTypes,
  IAutoMovieResolvedBones,
} from "@automovie/interface";

/**
 * A bone kept where it is: the bones of its leg that move and its target on posed
 * bones.
 */
export interface IPin {
  limb: readonly AutoMovieHumanoidBone[];
  target: (
    bones: IAutoMovieResolvedBones,
  ) => IAutoMovieMotionHumanBodyFitTypes.ITarget;
}
