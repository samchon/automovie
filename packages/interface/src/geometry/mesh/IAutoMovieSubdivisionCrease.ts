/**
 * Authored sharpness on one undirected edge of a subdivision cage.
 *
 * Interior edges below sharpness 10 lose one unit per refinement. A remaining
 * fraction blends the edge's sharp and smooth rules. A value of 10 is
 * permanently sharp, as OpenSubdiv `Sdc::Crease` (`SHARPNESS_INFINITE = 10.0f`,
 * `opensubdiv/sdc/crease.h`) defines; `Infinity` names the same permanently
 * sharp state. Every boundary edge uses permanent sharpness regardless of an
 * explicit value.
 */
export interface IAutoMovieSubdivisionCrease {
  /** Index of one end vertex of the cage edge. */
  from: number;

  /** Index of the other end vertex; the order of `from` and `to` is free. */
  to: number;

  /**
   * Sharpness from `0` (smooth) to `10` (infinitely sharp), or `Infinity` for
   * permanently sharp; fractional values below 10 blend the sharp and smooth
   * rules for one step.
   *
   * @minimum 0
   */
  sharpness: number;
}
