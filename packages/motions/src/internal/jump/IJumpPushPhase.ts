import type { IAutoMovieVector3 } from "@automovie/interface";

/**
 * One raw push instant shared by its arm, pelvis, rocker and posture writers.
 */
export interface IJumpPushPhase {
  /**
   * Seconds since the push's start.
   */
  time: number;

  /**
   * The original unlowered Hermite root, world metres.
   */
  root: IAutoMovieVector3;

  /**
   * The existing minimum-jerk ratio at this time, unitless.
   */
  ratio: number;

  /**
   * The existing carried entry-rate coefficient, seconds per unit rate.
   */
  carry: number;

  /**
   * The entered heading continued toward the jump heading, degrees.
   */
  yaw: number;

  /**
   * The entered pelvis continued toward upright, clinical degrees.
   */
  pelvis: readonly [number, number, number];
}
