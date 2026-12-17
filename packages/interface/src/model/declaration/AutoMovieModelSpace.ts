import type { IAutoMovieModelSpaceOctave } from "./IAutoMovieModelSpaceOctave";

/**
 * How places share a length. The last three names are those of CSS Box Alignment.
 *
 * - `"start"` puts each place where its own step starts, so the first stands on the
 *   near end and none on the far one: a window behind every post.
 * - `"between"` puts the first and the last on its ends.
 * - `"around"` keeps half a step before the first and after the last.
 * - `"evenly"` keeps a whole step before the first and after the last.
 * - {@link IAutoMovieModelSpaceOctave} shortens each step as frets do.
 */
export type AutoMovieModelSpace =
  | "start"
  | "between"
  | "around"
  | "evenly"
  | IAutoMovieModelSpaceOctave;
