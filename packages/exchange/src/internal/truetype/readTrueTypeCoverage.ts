import type { ITrueTypeBytes } from "./ITrueTypeBytes";
import { readTrueTypeUint16 } from "./readTrueTypeUint16";

/**
 * Coverage index of each covered glyph.
 *
 * @reference OpenType specification, "OpenType Layout Common Table Formats", Coverage
 * Table, https://learn.microsoft.com/typography/opentype/spec/chapter2
 */
export function readTrueTypeCoverage(
  reader: ITrueTypeBytes,
  at: number,
  wanted?: ReadonlySet<number>,
): Map<number, number> {
  const coverage: Map<number, number> = new Map();
  const format: number = word(at);
  const count: number = word(at + 2);
  if (format === 1)
    for (let index: number = 0; index < count; ++index) {
      const glyph: number = word(at + 4 + index * 2);
      if (wanted === undefined || wanted.has(glyph))
        coverage.set(glyph, index);
    }
  else if (format === 2)
    for (let index: number = 0; index < count; ++index) {
      const range: number = at + 4 + index * 6;
      const first: number = word(range);
      const last: number = word(range + 2);
      const start: number = word(range + 4);
      if (wanted !== undefined && wanted.size <= last - first + 1) {
        for (const glyph of wanted)
          if (glyph >= first && glyph <= last)
            coverage.set(glyph, start + glyph - first);
      } else {
        for (let glyph: number = first; glyph <= last; ++glyph)
          if (wanted === undefined || wanted.has(glyph))
            coverage.set(glyph, start + glyph - first);
      }
    }
  return coverage;

  function word(offset: number): number {
    return readTrueTypeUint16(reader, offset, "coverage");
  }
}
