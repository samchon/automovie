/**
 * A connector narrower than the mover.
 *
 * @todo Waits for the engine to plan a route for a body's shape, contacts and
 *   limits of turning. Then that query replaces this route.
 */
export interface IAutoMovieBuiltRouteNarrowConnector {
  /** Selects a narrow connector. */
  type: "narrow-connector";

  /** The connector. */
  connector: string;

  /** Its least usable width in metres. */
  width: number;
}
