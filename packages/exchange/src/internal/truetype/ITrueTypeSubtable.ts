import type { IAutoMovieFont } from "@automovie/interface";

import type { ITrueTypeBytes } from "./ITrueTypeBytes";

/** One subtable of a `cmap` table. */
export interface ITrueTypeSubtable {
  /** Reader over the whole `cmap` table. */
  readonly reader: ITrueTypeBytes;

  /** Byte of the subtable. */
  readonly at: number;

  /** Glyphs of the font. */
  readonly glyphCount: number;

  /** Receives what could not be read as stated. */
  readonly findings: IAutoMovieFont.IFinding[];
}
