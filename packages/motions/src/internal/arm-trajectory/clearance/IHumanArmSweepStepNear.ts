import type { IAutoMovieMotionHumanArmGeometry } from "@automovie/interface";

import type { IHumanArmSweepHalfStep } from "./IHumanArmSweepHalfStep";

/**
 * The arm at the next read waypoint and on the way to it.
 */
export interface IHumanArmSweepStepNear {
  /**
   * The next read waypoint.
   */
  at: number;

  /**
   * The arm placed there, with its collider probes.
   */
  placed: IAutoMovieMotionHumanArmGeometry.IPlaced;

  /**
   * The arm at every frame from the waypoint read to the next, in that order,
   * the waypoint read left out and the next last.
   */
  path: readonly IHumanArmSweepHalfStep[];
}
