import type { IAutoMovieVector3 } from "@automovie/interface";
import type { IClock } from "../../quadruped-placement/QuadrupedRideClock";
import type * as QuadrupedStridePlan from "../../quadruped-gait/QuadrupedStridePlan";
import * as EquineObstacle from "../EquineObstacle";

/**
 * One trial assembly of the ride, on which a takeoff candidate is measured.
 */
export interface ITrial {
  /*
   * The stride plan.
   */
  strides: QuadrupedStridePlan.IPlan;
  /*
   * The clock it was built on.
   */
  clock: IClock;
  /*
   * The animal's rest centre of mass, model metres.
   */
  centre: IAutoMovieVector3;
  /*
   * The displayed model parts, in model space, and the root's world placement
   * at a film second.
   */
  sample: (seconds: number) => EquineObstacle.ISample;
}
