import type { AutoMovieVector3Tuple } from "@automovie/interface";

/**
 * Affine place of one section, `origin + x * u + z * v`, or the derivative of
 * such a place by the phase of its span.
 */
export interface ISectionPlace {
  /** Place of the section's own zero, or its derivative. */
  origin: AutoMovieVector3Tuple;

  /** Image of the section's first unit, or its derivative. */
  u: AutoMovieVector3Tuple;

  /** Image of the section's second unit, or its derivative. */
  v: AutoMovieVector3Tuple;
}
