import type { IAutoMovieMotionTrajectory } from "@automovie/interface";

/**
 * One leg's stretch of the path: where it starts and its length along the
 * path, metres.
 */
export interface IMotionTrajectoryPathLeg {
  leg: IAutoMovieMotionTrajectory.ILeg;
  from: number;
  span: number;
}
