import type { IAutoMovieHumanWebColumnPinch } from "./IAutoMovieHumanWebColumnPinch";
import type { IAutoMovieHumanWebColumnPlain } from "./IAutoMovieHumanWebColumnPlain";

/**
 * A column down a child: a pinch (the web's margin, the parent's vertex at a
 * web's edge) or a plain column from one vertex of the parent's ring to its
 * child's section.
 */
export type IAutoMovieHumanWebColumn =
  | IAutoMovieHumanWebColumnPinch
  | IAutoMovieHumanWebColumnPlain;
