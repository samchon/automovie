import type { IAutoMovieFontSegment } from "@automovie/interface";

import type { IGlyphOutline } from "./IGlyphOutline";
import type { ITrueTypeBytes } from "./ITrueTypeBytes";

/** Font tables, glyph index and contour cache for a single outline read. */
export interface IReadTrueTypeGlyphOutlineProps {
  /**
   * Bounds-checked reader over the font bytes.
   */
  reader: ITrueTypeBytes;

  /**
   * Byte offset of the `glyf` table.
   */
  glyf: number;

  /**
   * `loca` offsets relative to `glyf`, one more than the glyph count, already
   * checked to increase within `glyf`.
   */
  loca: readonly number[];

  /**
   * Glyph index to read.
   */
  glyph: number;

  /**
   * Numbered points of the glyphs already read, by glyph index.
   */
  outlines: Map<number, IGlyphOutline>;

  /**
   * Contours already made, by glyph index.
   */
  cache: Map<number, IAutoMovieFontSegment[][]>;
}
