import type { IAutoMovieVector3 } from "@automovie/interface";

/**
 * One continuous extension's readers.
 */
export interface IMotionTrajectoryDenseExtension {
  /**
   * Its rotation vector.
   */
  curve: (u: number) => IAutoMovieVector3;

  /**
   * The vector's rate, per second.
   */
  derivative: (u: number) => IAutoMovieVector3;
}
