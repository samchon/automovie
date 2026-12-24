import type {
  IAutoMovieFont,
  IAutoMovieFontGlyph,
  IAutoMovieFontKerning,
  IAutoMovieFontSegment,
} from "@automovie/interface";

import { formatCount } from "../text/formatCount";
import type { ITableRecord } from "./ITableRecord";
import type { IGlyphOutline } from "./IGlyphOutline";
import type { ITrueTypeBytes } from "./ITrueTypeBytes";
import type { ITrueTypeOptions } from "./ITrueTypeOptions";
import type { ITrueTypeTables } from "./ITrueTypeTables";
import { REQUIRED } from "./REQUIRED";
import { chooseTrueTypeName } from "./chooseTrueTypeName";
import { readTrueTypeCharacterMap } from "./readTrueTypeCharacterMap";
import { readTrueTypeGlyphOutline } from "./readTrueTypeGlyphOutline";
import { readTrueTypeInt16 } from "./readTrueTypeInt16";
import { readTrueTypeKerning } from "./readTrueTypeKerning";
import { readTrueTypeNames } from "./readTrueTypeNames";
import { readTrueTypePairAdjustments } from "./readTrueTypePairAdjustments";
import { readTrueTypeTables } from "./readTrueTypeTables";
import { readTrueTypeUint16 } from "./readTrueTypeUint16";
import { readTrueTypeUint32 } from "./readTrueTypeUint32";

/** Decode the required TrueType tables from the supplied font bytes. */
export function decodeTrueTypeFont(
  bytes: Uint8Array,
  options: ITrueTypeOptions = {},
): IAutoMovieFont {
  const { reader, records: tables, open: table }: ITrueTypeTables =
    readTrueTypeTables(bytes);
  for (const name of REQUIRED)
    if (!tables.has(name))
      throw new Error(`The TrueType font is missing required table "${name}"`);
  const head: ITrueTypeBytes = table("head", 54);
  if (readTrueTypeUint32(head, 12, "head") !== 0x5f0f3cf5)
    throw new Error("TrueType head table magic number is not 0x5F0F3CF5");
  const unitsPerEm: number = readTrueTypeUint16(head, 18, "head");
  if (unitsPerEm < 16 || unitsPerEm > 16384)
    throw new Error(
      `TrueType units per em ${unitsPerEm} is outside the 16 to 16384 range the format allows`,
    );
  const longOffsets: boolean = readTrueTypeInt16(head, 50, "head") === 1;

  const hhea: ITrueTypeBytes = table("hhea", 36);
  const ascender: number = readTrueTypeInt16(hhea, 4, "hhea");
  const descender: number = readTrueTypeInt16(hhea, 6, "hhea");
  const lineGap: number = readTrueTypeInt16(hhea, 8, "hhea");
  const metrics: number = readTrueTypeUint16(hhea, 34, "hhea");
  const maxp: ITrueTypeBytes = table("maxp", 6);
  const glyphCount: number = readTrueTypeUint16(maxp, 4, "maxp");
  // Version 1.0 also declares the limits of its glyphs; version 0.5 ends at the count.
  const limited: boolean =
    readTrueTypeUint32(maxp, 0, "maxp") === 0x00010000 &&
    maxp.bytes.length >= 32;
  const maxCompositePoints: number | null = limited
    ? readTrueTypeUint16(maxp, 10, "maxp")
    : null;
  const maxComponentDepth: number = limited
    ? readTrueTypeUint16(maxp, 30, "maxp")
    : Infinity;
  if (metrics === 0 || metrics > glyphCount)
    throw new Error(
      `TrueType hhea declares ${formatCount(metrics, "horizontal metric")} for ${formatCount(glyphCount, "glyph")}`,
    );

  // Glyphs past the last full metric repeat its advance.
  const hmtx: ITrueTypeBytes = table(
    "hmtx",
    metrics * 4 + (glyphCount - metrics) * 2,
  );
  function advance(glyph: number): number {
    return readTrueTypeUint16(hmtx, Math.min(glyph, metrics - 1) * 4, "hmtx");
  }

  // loca: one offset per glyph and one past the last, increasing within glyf.
  const glyf: ITableRecord = tables.get("glyf")!;
  const locaTable: ITrueTypeBytes = table(
    "loca",
    (glyphCount + 1) * (longOffsets ? 4 : 2),
  );
  const loca: number[] = [];
  for (let glyph: number = 0; glyph <= glyphCount; ++glyph) {
    const value: number = longOffsets
      ? readTrueTypeUint32(locaTable, glyph * 4, "loca")
      : readTrueTypeUint16(locaTable, glyph * 2, "loca") * 2;
    if (value > glyf.length)
      throw new Error(
        `TrueType loca offset ${value} for glyph ${glyph} lies past the end of the ${glyf.length}-byte glyf table`,
      );
    if (glyph > 0 && value < loca[glyph - 1]!)
      throw new Error(
        `TrueType loca offset ${value} for glyph ${glyph} decreases from ${loca[glyph - 1]}`,
      );
    loca.push(value);
  }

  const characters: Map<number, number> = readTrueTypeCharacterMap(
    table("cmap", 4),
    glyphCount,
  );
  const outlines: Map<number, IGlyphOutline> = new Map();
  const cache: Map<number, IAutoMovieFontSegment[][]> = new Map();
  const glyphs: IAutoMovieFontGlyph[] = [];
  const codePoints: Map<number, number[]> = new Map();
  for (const [codePoint, glyph] of characters) {
    const contours: IAutoMovieFontSegment[][] = readTrueTypeGlyphOutline({
      reader,
      glyf: glyf.offset,
      loca,
      glyph,
      maxCompositePoints,
      outlines,
      cache,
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

  // Kerning by glyph pair, expanded to every code point pair that maps to it. A font
  // that states it in both tables means the same pairs, and GPOS is the newer one.
  // @todo Waits for `layoutText` of the geometry package to take the classes of glyphs
  //   that GPOS states. Then `IAutoMovieFont` holds them and no pair is spelled out.
  const kerning: IAutoMovieFontKerning[] = [];
  const pairs: ReadonlyMap<number, number> =
    (tables.has("GPOS")
      ? readTrueTypePairAdjustments(
          table("GPOS", 10),
          new Set(codePoints.keys()),
          options,
        )
      : null) ??
    (tables.has("kern") ? readTrueTypeKerning(table("kern", 4)) : new Map());
  for (const [key, value] of pairs) {
    if (value === 0) continue;
    for (const left of codePoints.get(Math.floor(key / 65536)) ?? [])
      for (const right of codePoints.get(key % 65536) ?? [])
        kerning.push({ left, right, value });
  }
  kerning.sort(
    (a: IAutoMovieFontKerning, b: IAutoMovieFontKerning): number =>
      a.left - b.left || a.right - b.right,
  );

  const findings: IAutoMovieFont.IFinding[] = [...outlines]
    .filter(
      ([, { depth }]: [number, IGlyphOutline]): boolean =>
        depth > maxComponentDepth,
    )
    .map(
      ([glyph, { depth }]: [number, IGlyphOutline]): IAutoMovieFont.IFinding => ({
        path: `glyf[${glyph}]`,
        reason: `The glyph nests ${formatCount(depth, "level")} of components, past the ${maxComponentDepth} that maxComponentDepth of the maxp table declares. It was read in full.`,
      }),
    );
  const names: IAutoMovieFont.IName[] = tables.has("name")
    ? readTrueTypeNames(table("name", 6))
    : [];
  return {
    unitsPerEm,
    ascender,
    descender,
    lineGap,
    glyphs,
    kerning,
    fsType: tables.has("OS/2")
      ? readTrueTypeUint16(table("OS/2", 10), 8, "OS/2")
      : null,
    names: {
      family: chooseTrueTypeName(names, 1, options.languages),
      licenseDescription: chooseTrueTypeName(names, 13, options.languages),
      licenseUrl: chooseTrueTypeName(names, 14, options.languages),
      ...(names.length === 0 ? {} : { all: names }),
    },
    ...(findings.length === 0 ? {} : { findings }),
  };
}
