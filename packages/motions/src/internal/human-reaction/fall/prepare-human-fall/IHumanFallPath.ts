import type { IAutoMovieMotionHumanFlightFallen } from "@automovie/interface";

import type { IDescent as IPrepareHumanFallDescent } from "./IDescent";

/** A measured fall and its prepared reader on the exit clock. */
export interface IHumanFallPath {
  measure: IAutoMovieMotionHumanFlightFallen;
  inflated?: number;
  at: IPrepareHumanFallDescent["at"];
}
