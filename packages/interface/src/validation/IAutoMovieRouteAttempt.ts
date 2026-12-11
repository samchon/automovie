import type { IAutoMovieVector3 } from "../geometry/IAutoMovieVector3";

/** A planned route and the progress available to preview. */
export type IAutoMovieRouteAttempt<Route> =
  | IAutoMovieRouteAttempt.ITraversable<Route>
  | IAutoMovieRouteAttempt.IUnavailable;

/** Traversable routes and requests without sampled progress. */
export namespace IAutoMovieRouteAttempt {
  /** A complete route or a traversable prefix to a reachable endpoint. */
  export interface ITraversable<Route> {
    /** Whether the route reaches the requested destination. */
    readonly type: "complete" | "partial";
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
