/**
 * A connector stop that lies only on walkable surfaces not yet available at
 * the planned time.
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
