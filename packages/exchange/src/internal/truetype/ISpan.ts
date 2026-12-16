import type { ITrueTypeBytes } from "./ITrueTypeBytes";

/**
 * The byte span one glyph owns, for reads that must stay inside it.
 */
export interface ISpan {
  /**
   * Reader over the font bytes.
   */
  reader: ITrueTypeBytes;

  /**
   * First byte past the glyph's `loca` span.
   */
  end: number;

  /**
   * Glyph index, for diagnostics.
   */
  glyph: number;
}
