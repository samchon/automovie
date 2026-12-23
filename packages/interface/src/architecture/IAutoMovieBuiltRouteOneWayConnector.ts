/**
 * A connector that runs only from an unreached space into a reached one: it
 * is authored one-way, or its current operating state drives it that way.
 *
 * @todo Waits for the engine to plan a route for a body's shape, contacts and
 *   limits of turning. Then that query replaces this route.
 */
export interface IAutoMovieBuiltRouteOneWayConnector {
  /** Selects a one-way connector. */
  type: "one-way-connector";

  /** The connector. */
  connector: string;
}
