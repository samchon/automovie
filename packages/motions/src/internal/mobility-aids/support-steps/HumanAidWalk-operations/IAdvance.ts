import type { IAutoMovieRigidTransform } from "@automovie/interface";

import type { IAdvancePause } from "../IAdvancePause";

/**
 * One prop advance and the floor poses it joins, in film seconds and world
 * metres.
 */
export interface IAdvance {
  /**
   * Lift begins.
   */
  start: number;

  /**
   * The next tip becomes planted.
   */
  end: number;

  /**
   * Start and finish floor poses.
   */
  floor: readonly [IAutoMovieRigidTransform, IAutoMovieRigidTransform];

  /**
   * The optional hold after both feet reach this station.
   */
  pause: IAdvancePause | undefined;
}
