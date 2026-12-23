import type { IAutoMovieFont } from "@automovie/interface";

import { decodeTrueTypeFont } from "../internal/truetype/decodeTrueTypeFont";
import { readTrueTypeNames } from "../internal/truetype/readTrueTypeNames";
import { readTrueTypeTables } from "../internal/truetype/readTrueTypeTables";
import type { ITrueTypeName } from "../internal/truetype/ITrueTypeName";
import type { ITrueTypeOptions } from "../internal/truetype/ITrueTypeOptions";
import type { ITrueTypeTables } from "../internal/truetype/ITrueTypeTables";

/** Decodes a single TrueType-outline font. */
export namespace AutoMovieIngestFont {
  /** Languages of names and the script of kerning. */
  export type IOptions = ITrueTypeOptions;

  /** One name of a font with its language. */
  export type IName = ITrueTypeName;

  /**
   * Decodes an uncompressed TrueType sfnt font.
   *
   * Prefers Unicode character map format 12 over 4. Returns closed quadratic
   * contours in font units. Kerning comes from the `GPOS` table, or from horizontal
   * format 0 of the `kern` table if `GPOS` states none. Skips hinting and checksum
   * verification.
   *
   * @param bytes Complete font bytes, borrowed for the decode.
   * @param options Wanted languages of the names. A name without one of them, or without
   *   a choice, is the first of the file.
   * @returns Owned font metrics, glyphs, kerning and available names.
   * @throws On unsupported containers or outlines, malformed required fields,
   *   or a read beyond a declared extent.
   */
  export function decode(
    bytes: Uint8Array,
    options: IOptions = {},
  ): IAutoMovieFont {
    return decodeTrueTypeFont(bytes, options);
  }

  /**
   * Lists every name of a font in every language, in the order of the file.
   *
   * @throws On unsupported containers or a read beyond a declared extent.
   */
  export function names(bytes: Uint8Array): IName[] {
    const tables: ITrueTypeTables = readTrueTypeTables(bytes);
    return tables.records.has("name")
      ? readTrueTypeNames(tables.open("name", 6))
      : [];
  }
}
