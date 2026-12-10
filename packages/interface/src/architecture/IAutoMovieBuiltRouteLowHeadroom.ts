import type { IAutoMovieRouteError } from "../validation/IAutoMovieRouteError";

/**
 * An end stands clear on a floor, but its space's stated volume does not
 * reach the mover's height above the floor there.
 */
export interface IAutoMovieBuiltRouteLowHeadroom extends IAutoMovieRouteError {
  /** Selects the low-headroom refusal. */
  readonly kind: "lowHeadroom";

  /** Which end. */
  end: "from" | "to";

  /** The space the end was given in. */
  space: string;
}
