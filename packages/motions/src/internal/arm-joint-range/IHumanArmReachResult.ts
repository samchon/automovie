import type { IAutoMovieQuaternion } from "@automovie/interface";

/**
 * The attitude taken: the requested one turned about the free axis, and the
 * turn in degrees.
 */
export interface IHumanArmReachResult {
  /**
   * The attitude, world.
   */
  rotation: IAutoMovieQuaternion;

  /**
   * The turn about the free axis from the requested attitude, degrees.
   */
  turn: number;
}
