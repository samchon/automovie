import type {
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanHand,
} from "@automovie/interface";

/** A digit surface and the joint its straight span starts at. */
export interface ISurfaceJoint {
  digit: IAutoMovieMotionHumanHand.DigitSurface;
  left: AutoMovieHumanoidBone;
  right: AutoMovieHumanoidBone;
}
