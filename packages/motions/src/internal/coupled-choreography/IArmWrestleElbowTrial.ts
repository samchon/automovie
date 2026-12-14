import type {
  IAutoMovieMotionHumanContactWindow,
  IAutoMoviePose,
} from "@automovie/interface";

/** Trial pose with a measured material bearing. */
export interface IArmWrestleElbowTrial {
  pose: IAutoMoviePose;
  pitch: number;
  bearing: IAutoMovieMotionHumanContactWindow.IMaterial;
}
