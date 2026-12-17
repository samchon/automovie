/**
 * How places share a length, as CSS Box Alignment distributes content.
 *
 * - `"between"` puts the first and the last on its ends.
 * - `"around"` keeps half a step before the first and after the last.
 * - `"evenly"` keeps a whole step before the first and after the last.
 */
export type AutoMovieModelSpace = "between" | "around" | "evenly";
