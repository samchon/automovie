/**
 * One horizontal kerning adjustment between two code points, from the pair
 * adjustments of `GPOS` or a `kern` format 0 subtable.
 *
 * Glyph pairs shared by several code points appear once per code point pair.
 */
export interface IAutoMovieFontKerning {
  /** Code point of the left glyph in reading order. */
  left: number;

  /** Code point of the right glyph in reading order. */
  right: number;

  /**
   * Adjustment added to the left glyph's advance, in font units; negative pulls
   * the pair together.
   */
  value: number;
}
