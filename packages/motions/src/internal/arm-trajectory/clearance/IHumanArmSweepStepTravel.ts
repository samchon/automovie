import type {
  IAutoMovieMotionHumanArmGeometry,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

/**
 * World displacements used to screen chords in an obstacle's opening frame.
 * Each carried endpoint stays within the sum of its link and shape
 * bounds. The same ball contains every chord between these endpoints.
 */
export interface IHumanArmSweepStepTravel {
  /**
   * Include each nonidentity carry while preparing the interval.
   */
  include(
    index: number,
    next: IAutoMovieVector3,
    turn: IAutoMovieQuaternion,
  ): void;

  /**
   * Probe displacement plus the probe side of the rotational lever, in metres.
   */
  probes(
    placed: readonly IAutoMovieMotionHumanArmGeometry.IPlaced[],
    indices: readonly number[],
  ): number;

  /**
   * Translation plus the obstacle side of the lever, by original shape
   * index in metres. Infinity leaves the shape to the carried box.
   */
  shapes: Float64Array;
}
