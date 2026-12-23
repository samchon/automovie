/**
 * A connector that does not open until after the planned time.
 *
 * @todo Waits for the engine to plan a route for a body's shape, contacts and
 *   limits of turning. Then that query replaces this route.
 */
export interface IAutoMovieBuiltRouteClosedConnector {
  /** Selects a closed connector. */
  type: "closed-connector";

  /** The connector. */
  connector: string;

  /** The shot-local second it opens. */
  availableFrom: number;
}
