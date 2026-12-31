import type { ITrueTypeBytes } from "./ITrueTypeBytes";
import { readTrueTypeUint16 } from "./readTrueTypeUint16";
import { requireTrueTypeSpan } from "./requireTrueTypeSpan";

/**
 * Class of each glyph that a class definition lists. Others belong to class 0.
 *
 * @reference OpenType specification, "OpenType Layout Common Table Formats", Class
 * Definition Table, https://learn.microsoft.com/typography/opentype/spec/chapter2
 */
export function readTrueTypeClasses(
  reader: ITrueTypeBytes,
  at: number,
  wanted?: ReadonlySet<number>,
): Map<number, number> {
  const classes: Map<number, number> = new Map();
  const format: number = word(at);
  if (format === 1) {
    const first: number = word(at + 2);
    const count: number = word(at + 4);
    requireTrueTypeSpan(reader, at + 6, count * 2, "class definition");
    if (wanted !== undefined && wanted.size < count) {
      for (const glyph of wanted)
        if (glyph >= first && glyph < first + count)
          classes.set(glyph, word(at + 6 + (glyph - first) * 2));
    } else {
      for (let index: number = 0; index < count; ++index) {
        const glyph: number = first + index;
        if (wanted === undefined || wanted.has(glyph))
          classes.set(glyph, word(at + 6 + index * 2));
      }
    }
  } else if (format === 2) {
    const count: number = word(at + 2);
    for (let index: number = 0; index < count; ++index) {
      const range: number = at + 4 + index * 6;
      const first: number = word(range);
      const last: number = word(range + 2);
      const value: number = word(range + 4);
      if (wanted !== undefined && wanted.size <= last - first + 1) {
        for (const glyph of wanted)
          if (glyph >= first && glyph <= last) classes.set(glyph, value);
      } else {
        for (let glyph: number = first; glyph <= last; ++glyph)
          if (wanted === undefined || wanted.has(glyph))
            classes.set(glyph, value);
      }
    }
  }
  return classes;

  function word(offset: number): number {
    return readTrueTypeUint16(reader, offset, "class definition");
  }
}
