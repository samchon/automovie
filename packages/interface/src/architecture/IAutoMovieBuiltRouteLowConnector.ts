/**
 * A connector lower than the mover.
 *
 * @todo Waits for the engine to plan a route for a body's shape, contacts and
 *   limits of turning. Then that query replaces this route.
 */
export interface IAutoMovieBuiltRouteLowConnector {
  /** Selects a low connector. */
  type: "low-connector";

  /** The connector. */
  connector: string;

  /** Its least clear height in metres. */
  clearHeight: number;
}
