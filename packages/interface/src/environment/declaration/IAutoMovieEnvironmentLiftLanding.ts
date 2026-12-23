import type { IAutoMovieEnvironmentFinish } from "./IAutoMovieEnvironmentFinish";

/**
 * The slab before the doors of every stop. It also carries the part of the doors
 * that reaches into the shaft.
 *
 * @todo Waits for the engine to drive the joints of any model by a schedule of
 *   targets. Then a jointed model with its schedule replaces this type.
 */
export interface IAutoMovieEnvironmentLiftLanding {
  /**
   * Size along `+X` about the doors' middle, metres. It covers their clear width.
   *
   * When absent, the landing is as wide as the shaft and its walls. A lift with
   * no shaft must state it.
   *
   * @exclusiveMinimum 0
   */
  width?: number;

  /**
   * Size from the edge at the car away from the car, metres. It reaches past the
   * front wall's outer face, and the slab begins at that face.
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
