import type { IAutoMovieFont } from "@automovie/interface";

import { formatCount } from "../text/formatCount";
import type { IGlyphOutline } from "./IGlyphOutline";
import type { ITrueTypeBytes } from "./ITrueTypeBytes";
import { readTrueTypeUint16 } from "./readTrueTypeUint16";
import { readTrueTypeUint32 } from "./readTrueTypeUint32";

/**
 * Finds the composite glyphs that pass the limits of the `maxp` table. They only serve to
 * reserve memory, so the glyphs are read in full. Version 0.5 states none.
 */
export function findGlyphExcess(
  maxp: ITrueTypeBytes,
  outlines: ReadonlyMap<number, IGlyphOutline>,
): IAutoMovieFont.IFinding[] {
  if (
    maxp.bytes.length < 32 ||
    readTrueTypeUint32(maxp, 0, "version") !== 0x00010000
  )
    return [];
  const mostPoints: number = readTrueTypeUint16(maxp, 10, "limits");
  const mostLevels: number = readTrueTypeUint16(maxp, 30, "limits");
  const findings: IAutoMovieFont.IFinding[] = [];
  for (const [glyph, { depth, points }] of outlines) {
    if (depth > mostLevels)
      findings.push({
        path: `glyf[${glyph}]`,
        reason: `The glyph nests ${formatCount(depth, "level")} of components, past the ${mostLevels} that maxComponentDepth of the maxp table declares. It was read in full.`,
      });
    if (depth > 0 && points.length > mostPoints)
      findings.push({
        path: `glyf[${glyph}]`,
        reason: `The composite glyph has ${formatCount(points.length, "point")}, past the ${mostPoints} that maxCompositePoints of the maxp table declares. It was read in full.`,
      });
  }
  return findings;
}
