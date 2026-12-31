import type { IAutoMovieFontGlyph } from "@automovie/interface";

/** One font of a text at its size, with its glyphs by code point. */
export interface IFontFace {
  /** Address of the font in the input. */
  path: string;

  /** Metres per font unit. */
  scale: number;

  /** Glyph and its position in the font, by code point. */
  glyphs: ReadonlyMap<number, { glyph: IAutoMovieFontGlyph; index: number }>;

  /** Kerning in font units by `left * CODE_POINT_COUNT + right` of its code points. */
  kerning: ReadonlyMap<number, number>;
}
