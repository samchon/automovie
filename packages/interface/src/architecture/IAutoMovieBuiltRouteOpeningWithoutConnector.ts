/**
 * An opening toward an unreached space that no connector passes through.
 *
 * @todo Waits for the engine to plan a route for a body's shape, contacts and
 *   limits of turning. Then that query replaces this route.
 */
export interface IAutoMovieBuiltRouteOpeningWithoutConnector {
  /** Selects an opening without a connector. */
  type: "opening-without-connector";

  /** The opening. */
  opening: string;

  /** The reached space it opens from. */
  from: string;

  /** The unreached space it opens into. */
  to: string;
}
