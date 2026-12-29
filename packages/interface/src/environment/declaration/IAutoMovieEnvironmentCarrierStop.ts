import type { IAutoMovieEnvironmentCarrierStopEntrance } from "./IAutoMovieEnvironmentCarrierStopEntrance";
import type { IAutoMovieEnvironmentCarrierStopSite } from "./IAutoMovieEnvironmentCarrierStopSite";

/** A stop selects either a site directly or an entrance declared on each serving car. */
export type IAutoMovieEnvironmentCarrierStop =
  | IAutoMovieEnvironmentCarrierStopSite
  | IAutoMovieEnvironmentCarrierStopEntrance;
