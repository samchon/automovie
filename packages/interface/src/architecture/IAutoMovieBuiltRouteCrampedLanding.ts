/**
 * A connector stop with no clear floor point beside it.
 *
 * @todo Waits for the engine to plan a route for a body's shape, contacts and
 *   limits of turning. Then that query replaces this route.
 */
export interface IAutoMovieBuiltRouteCrampedLanding {
  /** Selects a cramped stop. */
  type: "cramped-landing";

  /** The connector. */
  connector: string;

  /** The space the stop serves. */
  space: string;
}
