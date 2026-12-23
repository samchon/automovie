/**
 * A connector stop that lies only on walkable surfaces not yet available at
 * the planned time.
 *
 * @todo Waits for the engine to plan a route for a body's shape, contacts and
 *   limits of turning. Then that query replaces this route.
 */
export interface IAutoMovieBuiltRouteUnavailableLanding {
  /** Selects an unavailable stop. */
  type: "unavailable-landing";

  /** The connector. */
  connector: string;

  /** The space the stop serves. */
  space: string;

  /** The earliest-available surface holding the stop. */
  surface: string;

  /** The shot-local second that surface becomes available. */
  availableFrom: number;
}
