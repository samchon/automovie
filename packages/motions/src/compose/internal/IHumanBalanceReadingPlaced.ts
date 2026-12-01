import type { IAutoMovieVector3 } from "@automovie/interface";

import { readHumanFoot } from "../../posture/internal/readHumanFoot";

/*
 * Common solved geometry needed by all static balance measurements.
 */
export interface IHumanBalanceReadingPlaced {
  /*
   * Borrowed sole geometry bound to this trial's complete displayed FK.
   */
  feet: ReturnType<typeof readHumanFoot>;

  /*
   * Actual whole-body mass centre in world metres.
   */
  centre: IAutoMovieVector3;

  /*
   * Original foot-outline bearing points in their original order.
   */
  base: IAutoMovieVector3[];
}
