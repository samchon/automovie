import type { IAutoMovieRouteError } from "../validation/IAutoMovieRouteError";

/** An end lies on no walkable surface of its space. */
export interface IAutoMovieBuiltRouteOffFloor extends IAutoMovieRouteError {
  /** Selects the off-floor refusal. */
  readonly kind: "offFloor";

  /** Which end. */
  end: "from" | "to";

  /** The space the end was given in. */
  space: string;
}
