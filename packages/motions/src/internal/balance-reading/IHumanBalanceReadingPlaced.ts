import type { IAutoMovieVector3 } from "@automovie/interface";

import type { prepareReadHumanFoot } from "../../posture/internal/prepareReadHumanFoot";

/*
 * Common solved geometry needed by all static balance measurements.
 */
export interface IHumanBalanceReadingPlaced {
  /*
   * Borrowed sole geometry bound to this trial's complete displayed FK.
   */
  feet: ReturnType<ReturnType<typeof prepareReadHumanFoot>>;

  /*
   * Actual whole-body mass centre in world metres.
   */
  centre: IAutoMovieVector3;

  /*
   * Original foot-outline bearing points in their original order.
   */
  base: IAutoMovieVector3[];
}
