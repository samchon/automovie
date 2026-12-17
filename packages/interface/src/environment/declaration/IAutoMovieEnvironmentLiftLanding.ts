import type { IAutoMovieEnvironmentFinish } from "./IAutoMovieEnvironmentFinish";

/**
 * The slab before the doors of every stop. It also carries the part of the doors
 * that reaches into the shaft.
 */
export interface IAutoMovieEnvironmentLiftLanding {
  /**
   * Size along `+X` about the doors' middle, metres. It covers their clear width.
   *
   * @exclusiveMinimum 0
   */
  width: number;

  /**
   * Size from the wall's outer face away from the car, metres.
   *
   * @exclusiveMinimum 0
   */
  depth: number;

  /**
   * Thickness below the floor, metres.
   *
   * @exclusiveMinimum 0
   */
  thickness: number;

  /** Its faces. */
  finish: IAutoMovieEnvironmentFinish;
}
