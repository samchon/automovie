import type {
  IAutoMovieFont,
  IAutoMovieFontSegment,
} from "@automovie/interface";

import type { IGlyphOutline } from "./IGlyphOutline";
import type { ITableRecord } from "./ITableRecord";
import type { ITrueTypeBytes } from "./ITrueTypeBytes";

/** Font tables, glyph index and contour cache for a single outline read. */
export interface IReadTrueTypeGlyphOutlineProps {
  /**
   * Bounds-checked reader over the font bytes.
   */
  reader: ITrueTypeBytes;

  /**
   * Place of the `glyf` table, inside the font bytes.
   */
  glyf: ITableRecord;

  /**
   * `loca` offsets relative to `glyf` as the file states them, one more than the
   * glyphs that it locates.
   */
  loca: readonly number[];

  /**
   * Left side bearing of a glyph in font units, or null where the font holds none.
   */
  bearing: (glyph: number) => number | null;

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

  /**
   * Receives what could not be read as stated, once for each glyph read.
   */
  findings: IAutoMovieFont.IFinding[];
}
