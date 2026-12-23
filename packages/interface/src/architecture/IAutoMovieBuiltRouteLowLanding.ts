/**
 * A connector stop whose clear floor point lies where its space's stated
 * volume does not reach the mover's height.
 *
 * @todo Waits for the engine to plan a route for a body's shape, contacts and
 *   limits of turning. Then that query replaces this route.
 */
export interface IAutoMovieBuiltRouteLowLanding {
  /** Selects a low stop. */
  type: "low-landing";

  /** The connector. */
  connector: string;

  /** The space the stop serves. */
  space: string;
}
