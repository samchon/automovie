import type {
  IAutoMovieFont,
  IAutoMovieFontGlyph,
  IAutoMovieFontKerning,
  IAutoMovieFontSegment,
} from "@automovie/interface";

import { takePart } from "../fault/takePart";
import { formatCount } from "../text/formatCount";
import type { IGlyphOutline } from "./IGlyphOutline";
import type { ITrueTypeBytes } from "./ITrueTypeBytes";
import type { ITrueTypeOptions } from "./ITrueTypeOptions";
import type { ITrueTypeTables } from "./ITrueTypeTables";
import { MAX_KERNING_PAIRS } from "./MAX_KERNING_PAIRS";
import { REQUIRED } from "./REQUIRED";
import { chooseTrueTypeName } from "./chooseTrueTypeName";
import { findGlyphExcess } from "./findGlyphExcess";
import { fitTrueTypeRecords } from "./fitTrueTypeRecords";
import { readTrueTypeCharacterMap } from "./readTrueTypeCharacterMap";
import { readTrueTypeGlyphOutline } from "./readTrueTypeGlyphOutline";
import { readTrueTypeInt16 } from "./readTrueTypeInt16";
import { readTrueTypeKerning } from "./readTrueTypeKerning";
import { readTrueTypeNames } from "./readTrueTypeNames";
import { readTrueTypePairAdjustments } from "./readTrueTypePairAdjustments";
import { readTrueTypeTables } from "./readTrueTypeTables";
import { readTrueTypeUint16 } from "./readTrueTypeUint16";
import { readTrueTypeUint32 } from "./readTrueTypeUint32";

/**
 * Decode a TrueType font from its bytes. Throws only where no glyph could be drawn: no
 * TrueType outlines, a required table missing, no unit, no advance or no character.
 */
export function decodeTrueTypeFont(
  bytes: Uint8Array,
  options: ITrueTypeOptions = {},
): IAutoMovieFont {
  const maxKerningPairs: number = options.maxKerningPairs ?? MAX_KERNING_PAIRS;
  if (!Number.isSafeInteger(maxKerningPairs) || maxKerningPairs <= 0)
    throw new Error("TrueType maxKerningPairs must be a positive safe integer.");
  const findings: IAutoMovieFont.IFinding[] = [];
  const { reader, records: tables, open: table }: ITrueTypeTables =
    readTrueTypeTables(bytes, findings);
  for (const name of REQUIRED)
    if (!tables.has(name))
      throw new Error(`The TrueType font is missing required table "${name}"`);
  const head: ITrueTypeBytes = table("head", 54);
  const magic: number = readTrueTypeUint32(head, 12, "magic number");
  if (magic !== 0x5f0f3cf5)
    findings.push({
      path: "head",
      reason: `The magic number is 0x${magic.toString(16).padStart(8, "0")} and not 0x5f0f3cf5. The table was read as it stands.`,
    });
  const unitsPerEm: number = readTrueTypeUint16(head, 18, "units per em");
  if (unitsPerEm === 0)
    throw new Error(
      "The TrueType font states 0 units per em, so its outlines have no size",
    );
  if (unitsPerEm < 16 || unitsPerEm > 16384)
    findings.push({
      path: "head",
      reason: `The ${formatCount(unitsPerEm, "unit")} per em lie outside the 16 to 16384 of the format. They were used as stated.`,
    });
  const longOffsets: boolean = readTrueTypeInt16(head, 50, "head") === 1;

  const hhea: ITrueTypeBytes = table("hhea", 36);
  const stated: number = readTrueTypeUint16(hhea, 34, "count of metrics");
  const maxp: ITrueTypeBytes = table("maxp", 6);
  const glyphCount: number = readTrueTypeUint16(maxp, 4, "count of glyphs");
  if (stated > glyphCount)
    findings.push({
      path: "hhea",
      reason: `The table states ${formatCount(stated, "horizontal metric")} for ${formatCount(glyphCount, "glyph")}. The surplus ones were ignored.`,
    });

  // Glyphs past the last full metric repeat its advance and list their bearings behind.
  const hmtx: ITrueTypeBytes = table("hmtx", 0);
  const full: number = Math.min(stated, glyphCount);
  const metrics: number = fitTrueTypeRecords({
    source: hmtx,
    at: 0,
    size: 4,
    count: full,
    what: "horizontal metric",
    findings,
  });
  if (metrics === 0)
    throw new Error(
      "The TrueType font has no horizontal metric, so no glyph has an advance",
    );
  // The list starts behind the stated metrics, so it is lost where one of them is cut off.
  const bearings: number =
    metrics < full
      ? 0
      : fitTrueTypeRecords({
          source: hmtx,
          at: metrics * 4,
          size: 2,
          count: glyphCount - metrics,
          what: "left side bearing",
          findings,
        });
  function advance(glyph: number): number {
    return readTrueTypeUint16(hmtx, Math.min(glyph, metrics - 1) * 4, "hmtx");
  }
  function bearing(glyph: number): number | null {
    if (glyph < metrics) return readTrueTypeInt16(hmtx, glyph * 4 + 2, "hmtx");
    return glyph < metrics + bearings
      ? readTrueTypeInt16(hmtx, metrics * 4 + (glyph - metrics) * 2, "hmtx")
      : null;
  }

  // loca: one offset per glyph and one past the last. Each glyph judges its own.
  const locaTable: ITrueTypeBytes = table("loca", 0);
  const located: number = fitTrueTypeRecords({
    source: locaTable,
    at: 0,
    size: longOffsets ? 4 : 2,
    count: glyphCount + 1,
    what: "glyph offset",
    findings,
  });
  const loca: number[] = Array.from(
    { length: located },
    (_: unknown, glyph: number): number =>
      longOffsets
        ? readTrueTypeUint32(locaTable, glyph * 4, "loca")
        : readTrueTypeUint16(locaTable, glyph * 2, "loca") * 2,
  );

  const characters: Map<number, number> = readTrueTypeCharacterMap(
    table("cmap", 4),
    glyphCount,
    findings,
  );
  if (options.characters !== undefined) {
    const wanted: ReadonlySet<number> = new Set(
      Array.from(
        options.characters,
        (one: string): number => one.codePointAt(0)!,
      ),
    );
    for (const codePoint of characters.keys())
      if (!wanted.has(codePoint)) characters.delete(codePoint);
  }
  const outlines: Map<number, IGlyphOutline> = new Map();
  const cache: Map<number, IAutoMovieFontSegment[][]> = new Map();
  const glyphs: IAutoMovieFontGlyph[] = [];
  const codePoints: Map<number, number[]> = new Map();
  for (const [codePoint, glyph] of characters) {
    const contours: IAutoMovieFontSegment[][] = readTrueTypeGlyphOutline({
      reader,
      glyf: tables.get("glyf")!,
      loca,
      bearing,
      glyph,
      outlines,
      cache,
      findings,
    });
    glyphs.push({
      codePoint,
      advance: advance(glyph),
      contours: contours.map(
        (contour: IAutoMovieFontSegment[]): IAutoMovieFontSegment[] =>
          contour.map(
            (segment: IAutoMovieFontSegment): IAutoMovieFontSegment => ({
              start: [...segment.start],
              control: [...segment.control],
              end: [...segment.end],
            }),
          ),
      ),
    });
    const shared: number[] | undefined = codePoints.get(glyph);
    if (shared === undefined) codePoints.set(glyph, [codePoint]);
    else shared.push(codePoint);
  }
  findings.push(...findGlyphExcess(maxp, outlines));

  // Kerning by glyph pair, expanded to every code point pair that maps to it. A font
  // that states it in both tables means the same pairs, and GPOS is the newer one. Its
  // classes are spelled out as pairs, so a layout looks up one table for either.
  const kerning: IAutoMovieFontKerning[] = [];
  let kerningTruncated: boolean = false;
  const gposPairs: Map<number, number> | null = optional(
    "GPOS",
    (): Map<number, number> | null =>
      readTrueTypePairAdjustments(
        table("GPOS", 10),
        new Set(codePoints.keys()),
        { ...options, maxKerningPairs },
        (): void => {
          kerningTruncated = true;
        },
      ),
    "The kerning of this table was left out.",
  );
  const kerningSource: "GPOS" | "kern" = gposPairs !== null ? "GPOS" : "kern";
  const pairs: ReadonlyMap<number, number> =
    gposPairs ??
    optional(
      "kern",
      (): Map<number, number> => readTrueTypeKerning(table("kern", 4), findings),
      "The kerning of this table was left out.",
    ) ??
    new Map<number, number>();
  expandKerning: for (const [key, value] of pairs) {
    if (value === 0) continue;
    for (const left of codePoints.get(Math.floor(key / 65536)) ?? [])
      for (const right of codePoints.get(key % 65536) ?? []) {
        if (kerning.length >= maxKerningPairs) {
          kerningTruncated = true;
          break expandKerning;
        }
        kerning.push({ left, right, value });
      }
  }
  if (kerningTruncated)
    findings.push({
      path: kerningSource,
      reason: `Kerning pairs exceeded the limit of ${maxKerningPairs}. Only the first ${formatCount(kerning.length, "pair")} were kept.`,
    });
  kerning.sort(
    (a: IAutoMovieFontKerning, b: IAutoMovieFontKerning): number =>
      a.left - b.left || a.right - b.right,
  );

  const names: IAutoMovieFont.IName[] =
    optional(
      "name",
      (): IAutoMovieFont.IName[] => readTrueTypeNames(table("name", 6), findings),
      "The font was read without names.",
    ) ?? [];
  const fsType: number | null = optional(
    "OS/2",
    (): number => readTrueTypeUint16(table("OS/2", 10), 8, "fsType"),
    "The font was read without embedding permission bits.",
  );
  return {
    unitsPerEm,
    ascender: readTrueTypeInt16(hhea, 4, "hhea"),
    descender: readTrueTypeInt16(hhea, 6, "hhea"),
    lineGap: readTrueTypeInt16(hhea, 8, "hhea"),
    glyphs,
    kerning,
    fsType,
    names: {
      family: chooseTrueTypeName(names, 1, options.languages),
      licenseDescription: chooseTrueTypeName(names, 13, options.languages),
      licenseUrl: chooseTrueTypeName(names, 14, options.languages),
      ...(names.length === 0 ? {} : { all: names }),
    },
    ...(findings.length === 0 ? {} : { findings }),
  };

  /** What an optional table states, or null if it is absent or cannot be read. */
  function optional<Value>(
    name: string,
    read: () => Value,
    consequence: string,
  ): Value | null {
    return tables.has(name)
      ? takePart(findings, read, null, consequence)
      : null;
  }
}
