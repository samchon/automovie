/** A positive-length route to a reachable endpoint. */
export interface IAutoMovieRouteAttemptPartial<Route> {
  /** Preview can follow the sampled portion. */
  readonly type: "partial";

  /** The planner's ordinary route shape, including travel metadata. */
  readonly route: Route;
}
