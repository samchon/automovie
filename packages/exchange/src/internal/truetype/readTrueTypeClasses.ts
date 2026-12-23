import type { ITrueTypeBytes } from "./ITrueTypeBytes";
import { readTrueTypeUint16 } from "./readTrueTypeUint16";

/**
 * Class of each glyph that a class definition lists. Others belong to class 0.
 *
 * @reference OpenType specification, "OpenType Layout Common Table Formats", Class
 * Definition Table, https://learn.microsoft.com/typography/opentype/spec/chapter2
 */
export function readTrueTypeClasses(
  reader: ITrueTypeBytes,
  at: number,
): Map<number, number> {
  const classes: Map<number, number> = new Map();
  const format: number = word(at);
  if (format === 1) {
    const first: number = word(at + 2);
    const count: number = word(at + 4);
    for (let index: number = 0; index < count; ++index)
      classes.set(first + index, word(at + 6 + index * 2));
  } else if (format === 2) {
    const count: number = word(at + 2);
    for (let index: number = 0; index < count; ++index) {
      const range: number = at + 4 + index * 6;
      const last: number = word(range + 2);
      const value: number = word(range + 4);
      for (let glyph: number = word(range); glyph <= last; ++glyph)
        classes.set(glyph, value);
    }
  }
  return classes;

  function word(offset: number): number {
    return readTrueTypeUint16(reader, offset, "class definition");
  }
}
