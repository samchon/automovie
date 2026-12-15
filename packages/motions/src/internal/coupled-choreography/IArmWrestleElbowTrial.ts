import type {
  IAutoMovieMotionHumanContactWindow,
  IAutoMoviePose,
  IAutoMovieResolvedBone,
  IAutoMovieVector3,
} from "@automovie/interface";

/** Trial pose with a measured material bearing. */
export interface IArmWrestleElbowTrial {
  pose: IAutoMoviePose;
  elbow: IAutoMovieVector3;
  wrist: IAutoMovieResolvedBone;
  pitch: number;
  bearing: IAutoMovieMotionHumanContactWindow.IMaterial;
}
