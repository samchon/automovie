import { formatCount } from "../text/formatCount";
import type { ITrueTypeBytes } from "./ITrueTypeBytes";
import type { ITrueTypeSubtable } from "./ITrueTypeSubtable";
import { fitTrueTypeRecords } from "./fitTrueTypeRecords";
import { formatCodePoint } from "./formatCodePoint";
import { openTrueTypeBytes } from "./openTrueTypeBytes";
import { readTrueTypeUint32 } from "./readTrueTypeUint32";

/**
 * Reads the code points of a `cmap` subtable of format 12 (ISO/IEC 14496-22 §5.2.1).
 *
 * Its groups count more than its stated length, which is only compared with them.
 */
export function readTrueTypeGroups({
  reader,
  at,
  glyphCount,
  findings,
}: ITrueTypeSubtable): Map<number, number> {
  const table: ITrueTypeBytes = openTrueTypeBytes(
    reader.bytes.subarray(at),
    reader.name,
  );
  const length: number = readTrueTypeUint32(table, 4, "format 12 length");
  const stated: number = readTrueTypeUint32(table, 12, "format 12 header");
  const groups: number = fitTrueTypeRecords({
    source: table,
    at: 16,
    size: 12,
    count: stated,
    what: "format 12 group",
    findings,
  });
  if (length < 16 + groups * 12)
    findings.push({
      path: table.name,
      reason: `The format 12 subtable states a length of ${formatCount(length, "byte")}, less than its ${formatCount(groups, "group")} take. They were read past it.`,
    });

  const map: Map<number, number> = new Map();
  for (let group: number = 0; group < groups; ++group) {
    const record: number = 16 + group * 12;
    const first: number = readTrueTypeUint32(table, record, "group");
    const last: number = readTrueTypeUint32(table, record + 4, "group");
    const glyph: number = readTrueTypeUint32(table, record + 8, "group");
    // The last code point that Unicode and the glyphs of the font reach.
    const end: number = Math.min(
      last,
      0x10ffff,
      first + glyphCount - 1 - glyph,
    );
    if (last < first || end < last)
      findings.push({
        path: table.name,
        reason: `Group ${group} maps ${formatCodePoint(first)} to ${formatCodePoint(last)} from glyph ${glyph} on. ${
          last < first
            ? "It ends before it starts and was left out."
            : `The code points past ${last > 0x10ffff ? "U+10FFFF" : `the font's ${formatCount(glyphCount, "glyph")}`} were left out.`
        }`,
      });
    for (let codePoint: number = first; codePoint <= end; ++codePoint) {
      const own: number = glyph + codePoint - first;
      if (own !== 0 && codePoint !== 0xffff) map.set(codePoint, own);
    }
  }
  return map;
}
