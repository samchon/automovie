import type {
  IAutoMovieIntegrateMotionTrajectory,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

/** The retained stage data for one attempted dense extension. */
export interface IMotionTrajectoryDenseProps {
  /**
   * Step start, seconds.
   */
  t: number;
  /**
   * Step duration, seconds.
   */
  h: number;
  /**
   * Owned start vector, borrowed without mutation.
   */
  x: number[];
  /**
   * Start unit orientation, or null.
   */
  q: IAutoMovieQuaternion | null;
  /**
   * The already computed DP5 endpoint vector.
   */
  end: number[];
  /**
   * Endpoint algebra vector, absent without orientation.
   */
  rotation: IAutoMovieVector3 | undefined;
  /**
   * The seven original RHS stages.
   */
  stages: readonly IAutoMovieIntegrateMotionTrajectory.IRate[];
  /**
   * Their algebra derivatives, absent without orientation.
   */
  algebra: readonly (IAutoMovieVector3 | undefined)[] | undefined;
}
