import { ImportFault } from "../fault/ImportFault";
import { formatCount } from "../text/formatCount";
import type { ITrueTypeBytes } from "./ITrueTypeBytes";
import type { ITrueTypeSubtable } from "./ITrueTypeSubtable";
import { formatCodePoint } from "./formatCodePoint";
import { openTrueTypeBytes } from "./openTrueTypeBytes";
import { readTrueTypeInt16 } from "./readTrueTypeInt16";
import { readTrueTypeUint16 } from "./readTrueTypeUint16";
import { requireTrueTypeSpan } from "./requireTrueTypeSpan";

/**
 * Reads the code points of a `cmap` subtable of format 4 (ISO/IEC 14496-22 §5.2.1).
 *
 * Its arrays count more than its stated length, which is only compared with them.
 */
export function readTrueTypeSegments({
  reader,
  at,
  glyphCount,
  findings,
}: ITrueTypeSubtable): Map<number, number> {
  const table: ITrueTypeBytes = openTrueTypeBytes(
    reader.bytes.subarray(at),
    reader.name,
  );
  const length: number = readTrueTypeUint16(table, 2, "format 4 length");
  const doubled: number = readTrueTypeUint16(table, 6, "format 4 header");
  const segments: number = Math.floor(doubled / 2);
  if (segments === 0)
    throw new ImportFault(
      table.name,
      "The format 4 subtable states no segment.",
    );
  if (doubled % 2 !== 0)
    findings.push({
      path: table.name,
      reason: `The format 4 subtable states twice its segments as the odd number ${doubled}. It was read with ${formatCount(segments, "segment")}.`,
    });
  const ends: number = 14;
  const starts: number = ends + segments * 2 + 2;
  const deltas: number = starts + segments * 2;
  const ranges: number = deltas + segments * 2;
  requireTrueTypeSpan(table, ends, segments * 8 + 2, "segment arrays");
  if (length < ranges + segments * 2)
    findings.push({
      path: table.name,
      reason: `The format 4 subtable states a length of ${formatCount(length, "byte")}, less than its ${formatCount(segments, "segment")} take. They were read past it.`,
    });

  const map: Map<number, number> = new Map();
  for (let segment: number = 0; segment < segments; ++segment) {
    const end: number = word(ends + segment * 2);
    const start: number = word(starts + segment * 2);
    const delta: number = readTrueTypeInt16(
      table,
      deltas + segment * 2,
      "segment",
    );
    const rangeAt: number = ranges + segment * 2;
    const range: number = word(rangeAt);
    if (end < start) {
      findings.push({
        path: table.name,
        reason: `Segment ${segment} ends at ${formatCodePoint(end)}, before it starts at ${formatCodePoint(start)}. It was left out.`,
      });
      continue;
    }
    let lost: number = 0;
    for (let codePoint: number = start; codePoint <= end; ++codePoint) {
      // U+FFFF only closes the list of segments.
      if (codePoint === 0xffff) continue;
      let glyph: number;
      if (range === 0) glyph = (codePoint + delta) & 0xffff;
      else {
        // idRangeOffset counts bytes from its own slot into glyphIdArray.
        const entry: number = rangeAt + range + 2 * (codePoint - start);
        if (entry + 2 > table.bytes.byteLength) {
          ++lost;
          continue;
        }
        glyph = word(entry);
        if (glyph !== 0) glyph = (glyph + delta) & 0xffff;
      }
      if (glyph >= glyphCount) ++lost;
      else if (glyph !== 0) map.set(codePoint, glyph);
    }
    if (lost > 0)
      findings.push({
        path: table.name,
        reason: `Segment ${segment} maps ${formatCount(lost, "code point")} from ${formatCodePoint(start)} to ${formatCodePoint(end)} to none of the font's ${formatCount(glyphCount, "glyph")}. They were left out.`,
      });
  }
  return map;

  function word(offset: number): number {
    return readTrueTypeUint16(table, offset, "segment");
  }
}
