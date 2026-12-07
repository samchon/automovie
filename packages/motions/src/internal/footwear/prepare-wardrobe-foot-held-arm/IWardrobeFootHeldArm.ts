import type {
  IAutoMovieMotionHumanArmClearance,
  IAutoMovieMotionHumanHand,
  IAutoMoviePose,
  IAutoMovieSwivelSeed,
  IAutoMovieVector3,
} from "@automovie/interface";

export interface IWardrobeFootHeldArm {
  pose: IAutoMoviePose;
  angles: IAutoMovieMotionHumanArmClearance.IArm;
  seed: IAutoMovieSwivelSeed;
  wrist: IAutoMovieMotionHumanHand.IWrist;
  elbow: IAutoMovieVector3;
}
