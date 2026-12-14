import type {
  IAutoMovieMotionFrameSample,
  IAutoMovieVector3,
} from "@automovie/interface";

/** The attitude channels of an orthonormal frame. */
export interface IThrustFrame {
  transform: IAutoMovieMotionFrameSample["transform"];
  angularVelocity: IAutoMovieVector3;
}
