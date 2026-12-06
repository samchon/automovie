import type { IAutoMovieVector3 } from "@automovie/interface";

/** One interval evaluated at its share: the point, its first three derivatives in seconds, and the interval. */
export interface IMotionTrajectoryTimedEvaluation {
  point: IAutoMovieVector3;
  velocity: IAutoMovieVector3;
  acceleration: IAutoMovieVector3;
  jerk: IAutoMovieVector3;
  interval: number;
}
