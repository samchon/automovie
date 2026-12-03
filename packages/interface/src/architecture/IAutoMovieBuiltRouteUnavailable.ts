/**
 * An end lies only on walkable surfaces that are not yet available at the
 * planned time.
 */
export interface IAutoMovieBuiltRouteUnavailable {
  /** Selects a refusal. */
  success: false;

  /** Selects the unavailable refusal. */
  type: "unavailable";

  /** Which end. */
  end: "from" | "to";

  /** The space the end was given in. */
  space: string;

  /** The earliest-available surface holding the end. */
  surface: string;

  /** The shot-local second that surface becomes available. */
  availableFrom: number;

  /** What is wrong. */
  reason: string;

  /** How to fix it. */
  remedy: string;
}
