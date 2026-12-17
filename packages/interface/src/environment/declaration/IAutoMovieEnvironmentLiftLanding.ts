import type { IAutoMovieEnvironmentFinish } from "./IAutoMovieEnvironmentFinish";

/** The slab before the doors of every stop. */
export interface IAutoMovieEnvironmentLiftLanding {
  /**
   * Size along `+X` about the doors' middle, metres. It is no narrower than their
   * clear width.
   *
   * @exclusiveMinimum 0
   */
  width: number;

  /**
   * Size away from the car, metres.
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
