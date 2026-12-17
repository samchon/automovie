import type { IAutoMovieEnvironmentFinish } from "./IAutoMovieEnvironmentFinish";
import type { IAutoMovieEnvironmentWallReference } from "./IAutoMovieEnvironmentWallReference";

/**
 * A wall that differs from the rest of its building. Absent an `edge`, it is
 * every straight wall between its two sides.
 */
export interface IAutoMovieEnvironmentWall extends IAutoMovieEnvironmentWallReference {
  /**
   * Its thickness, metres; the building's when absent.
   *
   * @exclusiveMinimum 0
   */
  thickness?: number;

  /** Its faces; the building's when absent. */
  finish?: IAutoMovieEnvironmentFinish;
}
