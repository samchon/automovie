import type { IAutoMovieFontGlyph } from "./IAutoMovieFontGlyph";
import type { IAutoMovieFontKerning } from "./IAutoMovieFontKerning";

/**
 * A TrueType font decoded into outlines, metrics and names, all in font units.
 *
 * `ingest` decodes the bytes (ISO/IEC 14496-22); `engine` lays text out without
 * reading font bytes. The same bytes always decode to the same record.
 *
 * Kerning is the horizontal pair adjustment of `GPOS`, or of `kern` format 0 when
 * `GPOS` states none. Other positioning, `GSUB` and complex-script shaping are not
 * applied, so the browser sets a text whose script needs them, from the same file.
 */
export interface IAutoMovieFont {
  /**
   * Font units per em from `head`, a positive integer; a size in metres divided
   * by it scales every length.
   *
   * @exclusiveMinimum 0
   */
  unitsPerEm: number;

  /** Typographic ascent above the baseline from `hhea`, font units. */
  ascender: number;

  /** Typographic descent from `hhea`, font units, negative below the baseline. */
  descender: number;

  /**
   * Extra space between lines from `hhea`, in font units; nonnegative in
   * well-formed fonts.
   */
  lineGap: number;

  /** One glyph per mapped Unicode code point, in increasing code point order. */
  glyphs: IAutoMovieFontGlyph[];

  /**
   * Kerning pairs by code point, ordered by left then right; empty when the font
   * states none.
   */
  kerning: IAutoMovieFontKerning[];

  /**
   * The `OS/2` `fsType` embedding permission bits, or `null` without an `OS/2`
   * table. Descriptive; compilation does not judge legal rights.
   */
  fsType: number | null;

  /** Descriptive `name` table records, each `null` when absent. */
  names: IAutoMovieFont.INames;

  /**
   * What the file states otherwise than it is, though it could be read, such as a
   * glyph nested deeper than the font declares. Absent for none.
   */
  findings?: IAutoMovieFont.IFinding[];
}

/** Named shapes of `IAutoMovieFont`. */
export namespace IAutoMovieFont {
  /** The `names` of `IAutoMovieFont`. */
  export interface INames {
    /** Name ID 1, the font family. */
    family: string | null;

    /** Name ID 13, the licence description. */
    licenseDescription: string | null;

    /** Name ID 14, the licence information URL. */
    licenseUrl: string | null;

    /**
     * Every name in every language, in the order of the file, from which the three
     * above were chosen. Absent when the font states none.
     */
    all?: IName[];
  }

  /** One name that a font states about itself. */
  export interface IName {
    /**
     * Name ID of the format, such as 1 for the family and 16 for the typographic
     * family.
     *
     * @type uint
     */
    readonly id: number;

    /** BCP 47 tag of its language, or `und` where the record states none. */
    readonly language: string;

    /** The text. */
    readonly text: string;
  }

  /** One observation about a font that could be read. */
  export interface IFinding {
    /** Place in the file, such as `glyf[12]`. */
    readonly path: string;

    /** What was found and how it was read. */
    readonly reason: string;
  }
}
