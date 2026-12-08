import type { IAutoMovieVector3 } from "@automovie/interface";

import type { IQuadrupedStridePlanPlan } from "../quadruped-gait/IQuadrupedStridePlanPlan";
import type { IQuadrupedRideClockClock } from "../quadruped-placement/IQuadrupedRideClockClock";
import type { IEquineObstacleSample } from "./IEquineObstacleSample";

/**
 * One trial assembly of the ride, on which a takeoff candidate is measured.
 */
export interface IEquineJumpTrial {
  /**
   * The stride plan.
   */
  strides: IQuadrupedStridePlanPlan;
  /**
   * The clock it was built on.
   */
  clock: IQuadrupedRideClockClock;
  /**
   * The animal's rest centre of mass, model metres.
   */
  centre: IAutoMovieVector3;
  /**
   * The displayed model parts, in model space, and the root's world placement
   * at a film second.
   */
  sample: (seconds: number) => IEquineObstacleSample;
}
