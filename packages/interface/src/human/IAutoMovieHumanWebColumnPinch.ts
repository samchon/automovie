import type { IAutoMovieHumanWeb } from "./IAutoMovieHumanWeb";

/** The `kind: "pinch"` variant of `IAutoMovieHumanWebColumn`. */
export interface IAutoMovieHumanWebColumnPinch {
  /** A web's pinch. */
  kind: "pinch";

  /** The parent's ring vertex. */
  v: number;

  /** The web it bounds. */
  web: IAutoMovieHumanWeb;
}
