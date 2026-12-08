import type {
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

/** A posed bone's rotation and its point transform. */
export interface IPoseSweepMotionResult {
  rotation: IAutoMovieQuaternion;
  apply: (point: IAutoMovieVector3) => IAutoMovieVector3;
}
