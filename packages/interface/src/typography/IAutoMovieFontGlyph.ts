import type { IAutoMovieFontSegment } from "./IAutoMovieFontSegment";

/**
 * The outline and horizontal advance a decoded font gives one code point.
 *
 * Composite glyphs arrive flattened, so consumers never resolve components.
 * Code points mapping to one glyph each carry their own copy.
 */
export interface IAutoMovieFontGlyph {
  /** Unicode scalar value the font's `cmap` maps to this glyph. */
  codePoint: number;

  /**
   * Horizontal advance from the `hmtx` table, font units, nonnegative.
   *
   * @minimum 0
   */
  advance: number;

  /**
   * Closed contours in font order, each a nonempty chain of quadratic segments;
   * empty for a glyph with no outline, such as a space. The ink is every place
   * that they wind around, so contours may cross and a hole runs against the
   * contour around it.
   */
  contours: IAutoMovieFontSegment[][];
}
