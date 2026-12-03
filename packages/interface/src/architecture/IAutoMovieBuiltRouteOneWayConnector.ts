/**
 * A connector that runs only from an unreached space into a reached one: it
 * is authored one-way, or its current operating state drives it that way.
 */
export interface IAutoMovieBuiltRouteOneWayConnector {
  /** Selects a one-way connector. */
  type: "one-way-connector";

  /** The connector. */
  connector: string;
}
