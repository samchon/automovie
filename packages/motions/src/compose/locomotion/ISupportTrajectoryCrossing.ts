import type { IAutoMovieVector3 } from "@automovie/interface";

import { type ISupportContactPlaced } from "../../internal/support-contacts/ISupportContactPlaced";

/*
 * One stepping limb's move with the waypoints its trajectory gives.
 */
export interface ISupportTrajectoryCrossing {
  /*
   * The contact the limb steps to.
   */
  contact: ISupportContactPlaced;

  /*
   * The contact it leaves.
   */
  previous: ISupportContactPlaced;

  /*
   * World points, metres, its toe joint passes over in order; empty for the
   * ordinary swing.
   */
  waypoints: readonly IAutoMovieVector3[];
}
