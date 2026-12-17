import type { IAutoMovieEnvironmentFinish } from "./IAutoMovieEnvironmentFinish";

/**
 * The walls of a lift that stands free. Their inner faces clear the box of the
 * car with its doors open, so the shaft's size follows from the car.
 */
export interface IAutoMovieEnvironmentLiftShaft {
  /**
   * Thickness of the walls, metres.
   *
   * @exclusiveMinimum 0
   */
  thickness: number;

  /**
   * Least distance between the car and the side and back walls, metres.
   *
   * @minimum 0
   */
  clearance: number;

  /**
   * Depth below the lowest stop, metres.
   *
   * @minimum 0
   */
  pit: number;

  /**
   * Height above the car at the highest stop, metres.
   *
   * @minimum 0
   */
  overhead: number;

  /** Its faces. */
  finish: IAutoMovieEnvironmentFinish;
}
