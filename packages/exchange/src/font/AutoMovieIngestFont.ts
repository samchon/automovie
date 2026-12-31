import type { IAutoMovieFont } from "@automovie/interface";

import { takePart } from "../internal/fault/takePart";
import type { ITrueTypeOptions } from "../internal/truetype/ITrueTypeOptions";
import type { ITrueTypeTables } from "../internal/truetype/ITrueTypeTables";
import { chooseTrueTypeName } from "../internal/truetype/chooseTrueTypeName";
import { decodeTrueTypeFont } from "../internal/truetype/decodeTrueTypeFont";
import { readTrueTypeNames } from "../internal/truetype/readTrueTypeNames";
import { readTrueTypeTables } from "../internal/truetype/readTrueTypeTables";

/** Decodes a single TrueType-outline font. */
export namespace AutoMovieIngestFont {
  /** Languages of names, the characters to read and the script of kerning. */
  export type IOptions = ITrueTypeOptions;

  /** One name of a font with its language. */
  export type IName = IAutoMovieFont.IName;

  /** A part of a font that was read otherwise than the file states it. */
  export type IFinding = IAutoMovieFont.IFinding;

  /**
   * Decodes an uncompressed TrueType sfnt font, or the first font of a collection.
   *
   * Prefers Unicode character map format 12 over 4. Returns closed quadratic
   * contours in font units. Kerning comes from the `GPOS` table, or from horizontal
   * format 0 of the `kern` table if `GPOS` states none. Skips hinting and checksum
   * verification.
   *
   * A part that breaks the format is told in `findings` and the rest is read: a glyph
   * whose outline cannot be read is empty and keeps its advance, a component, character
   * or name that leads nowhere is left out, kerning pairs beyond `maxKerningPairs`
   * (default 65,536) are omitted with a finding, and a faulty table of kerning, names or
   * permissions counts as absent.
   *
   * @param bytes Complete font bytes, borrowed for the decode.
   * @param options Wanted languages of the names, character subset, script/language of
   *   kerning and kerning pair budget. A name without one of the wanted languages, or
   *   without a choice, is the first of the file. With `characters`, only their glyphs and
   *   the kerning among them are read.
   * @returns Owned font metrics, glyphs, kerning and available names.
   * @throws On another container or outlines of another kind, a required table that is
   *   missing or too short, 0 units per em, no horizontal metric, no readable Unicode
   *   character map of format 4 or 12, or an invalid `maxKerningPairs` limit.
   */
  export function decode(
    bytes: Uint8Array,
    options: IOptions = {},
  ): IAutoMovieFont {
    return decodeTrueTypeFont(bytes, options);
  }

  /**
   * Chooses the text of a name of a decoded font in the first of the wanted languages
   * that it has, otherwise its first record.
   *
   * @param id Name ID of the format, such as 16 for the typographic family.
   * @param languages BCP 47 tags, the best first. "ko" finds "ko-KR".
   * @returns The text, or null when the font states no such name.
   */
  export function chooseName(
    font: Pick<IAutoMovieFont, "names">,
    id: number,
    languages: readonly string[] = [],
  ): string | null {
    return chooseTrueTypeName(font.names.all ?? [], id, languages);
  }

  /**
   * Lists every name of a font in every language, in the order of the file.
   *
   * @param findings Receives the faults of the directory and of the names, which are
   *   left out.
   * @throws On another container or outlines of another kind.
   */
  export function names(bytes: Uint8Array, findings: IFinding[] = []): IName[] {
    const tables: ITrueTypeTables = readTrueTypeTables(bytes, findings);
    return tables.records.has("name")
      ? takePart(
          findings,
          (): IName[] => readTrueTypeNames(tables.open("name", 6), findings),
          [],
          "The font was read without names.",
        )
      : [];
  }
}
