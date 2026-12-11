import type { IAutoMovieVector3 } from "../geometry/IAutoMovieVector3";

/** A route's preview value when the requested destination cannot be reached. */
export type IAutoMovieRouteAttempt<Route> =
  | IAutoMovieRouteAttempt.IPartial<Route>
  | IAutoMovieRouteAttempt.IUnavailable;

/** Preview progress retained when a route could not be completed. */
export namespace IAutoMovieRouteAttempt {
  /** A positive-length route to a reachable endpoint. */
  export interface IPartial<Route> {
    /** Preview can follow the sampled portion. */
    readonly type: "partial";
    /** The planner's ordinary route, including travel metadata. */
    readonly route: Route;
  }

  /** A route request with no sampled progress. */
  export interface IUnavailable {
    /** Preview has no traversable route. */
    readonly type: "unavailable";
    /** The placed origin, or null when placement failed. */
    readonly origin: IAutoMovieVector3 | null;
  }
}
