import type { IAutoMovieIntegrateMotionTrajectory } from "@automovie/interface";

/** A fixed-grid trajectory that also reads one block of its state. */
export interface IMotionTrajectoryFixed
  extends IAutoMovieIntegrateMotionTrajectory.ITrajectory {
  /**
   * Prepare a reader of the state components `[offset, offset + width)`.
   *
   * Each read locates the interval and evaluates only those components, with
   * the values `at(t).x` holds at the same indices.
   */
  slice: (offset: number, width: number) => (t: number) => number[];
}
