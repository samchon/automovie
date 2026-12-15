import type { AutoMovieVector2Tuple } from "../geometry/primitive/AutoMovieVector2Tuple";

/**
 * One quadratic Bézier segment of a glyph contour, in font units with `+x`
 * along the baseline and `+y` up.
 *
 * The decoder writes every piece in one form: a straight piece carries its
 * control point at the midpoint of its ends. Segments are in font order, each
 * `start` equal to the previous `end`, and the last `end` equal to the first
 * `start`.
 */
export interface IAutoMovieFontSegment {
  /** On-curve start point, font units. */
  start: AutoMovieVector2Tuple;

  /**
   * Off-curve control point in font units; the midpoint of `start` and `end`
   * for a straight piece.
   */
  control: AutoMovieVector2Tuple;

  /** On-curve end point, font units. */
  end: AutoMovieVector2Tuple;
}
