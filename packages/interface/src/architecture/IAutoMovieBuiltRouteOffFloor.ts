/** An end lies on no walkable surface of its space. */
export interface IAutoMovieBuiltRouteOffFloor {
  /** Selects a refusal. */
  success: false;

  /** Selects the off-floor refusal. */
  type: "off-floor";

  /** Which end. */
  end: "from" | "to";

  /** The space the end was given in. */
  space: string;

  /** What is wrong. */
  reason: string;

  /** How to fix it. */
  remedy: string;
}
