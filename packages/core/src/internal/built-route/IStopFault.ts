import type {
  IAutoMovieBuiltConnector,
  IAutoMovieBuiltRouteCrampedLanding,
  IAutoMovieBuiltRouteLandingOffFloor,
  IAutoMovieBuiltRouteLowLanding,
  IAutoMovieBuiltRouteUnavailableLanding,
} from "@automovie/interface";

/**
 * A connector stop that stands on no clear floor, with its connector.
 */
export interface IStopFault {
  connector: IAutoMovieBuiltConnector;
  blocker:
    | IAutoMovieBuiltRouteLandingOffFloor
    | IAutoMovieBuiltRouteCrampedLanding
    | IAutoMovieBuiltRouteUnavailableLanding
    | IAutoMovieBuiltRouteLowLanding;
}
