import type {
  IAutoMovieMotionPose,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

/** Prepared read-only stride evaluator with zero read-time solves or throws. */
export interface IPreparedStridePose {
  pose(t: number): IAutoMovieMotionPose;
  root(t: number): IAutoMovieRigidTransform;
  readonly peaks: readonly number[];
}
