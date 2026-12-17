import type { IAutoMovieEnvironmentFinish } from "./IAutoMovieEnvironmentFinish";

/**
 * The walls of a lift that stands free. Their inner faces clear the box of the
 * car with its doors closed and open, and what the landing doors reach into the
 * shaft, so the shaft's size follows from both.
 */
export interface IAutoMovieEnvironmentLiftShaft {
  /**
   * Least distance between the car and the side and back walls, metres.
   *
   * @minimum 0
   */
  clearance: number;

  /**
   * Depth below the lowest stop, metres. It holds what the car has below its
   * sill.
   *
   * @minimum 0
   */
  pit: number;

  /**
   * Height above the car at the highest stop, metres. The landing doors there end
   * below it.
   *
   * @minimum 0
   */
  overhead: number;

  /** Its faces. */
  finish: IAutoMovieEnvironmentFinish;
}
