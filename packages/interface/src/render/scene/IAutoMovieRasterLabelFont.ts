/** The dots of the letters stamped on a picture, with every size in font dots. */
export interface IAutoMovieRasterLabelFont {
  /** Columns of a glyph that `widths` does not list. */
  readonly glyphWidth: number;

  /** Rows of one glyph. */
  readonly glyphHeight: number;

  /** Empty columns between glyphs, and empty rows between lines. */
  readonly spacing: number;

  /** Rows and columns of ground around the text. */
  readonly padding: number;

  /** Columns of each character that is wider or narrower than `glyphWidth`, at most 31. */
  readonly widths?: Readonly<Record<string, number>>;

  /**
   * Rows of each character from the top, each row's leftmost column in its
   * highest bit. A character that is not listed is spelled as its code
   * points, and drawn as an empty frame when the font lacks that spelling.
   */
  readonly glyphs: Readonly<Record<string, readonly number[]>>;
}
