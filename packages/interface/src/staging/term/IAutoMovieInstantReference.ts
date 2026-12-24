import type { IAutoMovieInstantBetween } from "./IAutoMovieInstantBetween";
import type { IAutoMovieInstantEdge } from "./IAutoMovieInstantEdge";
import type { IAutoMovieInstantNamed } from "./IAutoMovieInstantNamed";

/**
 * A moment on the staging's clock.
 *
 * A reference names a declared instant or the edge of a declared statement. It
 * is a type of its own, so no text is ever searched for names of moments.
 */
export type IAutoMovieInstantReference =
  | IAutoMovieInstantNamed
  | IAutoMovieInstantEdge
  | IAutoMovieInstantBetween;
