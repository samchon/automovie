import type { IAutoMovieRouteAttemptPartial } from "./IAutoMovieRouteAttemptPartial";
import type { IAutoMovieRouteAttemptUnavailable } from "./IAutoMovieRouteAttemptUnavailable";

/** A route's preview value when the requested destination cannot be reached. */
export type IAutoMovieRouteAttempt<Route> =
  | IAutoMovieRouteAttemptPartial<Route>
  | IAutoMovieRouteAttemptUnavailable;
