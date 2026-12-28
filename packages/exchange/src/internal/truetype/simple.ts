import { ImportFault } from "../fault/ImportFault";
import type { IGlyphOutline } from "./IGlyphOutline";
import type { ISpan } from "./ISpan";
import { at } from "./at";

/**
 * Decode the numbered points of a simple glyph with the x of its origin.
 */
export function simple(
  span: ISpan,
  offset: number,
  count: number,
  origin: number,
): IGlyphOutline {
  if (count === 0) return { points: [], ends: [], depth: 0, origin };
  const ends: number[] = [];
  for (let contour: number = 0; contour < count; ++contour) {
    const last: number = at(span, offset + contour * 2, 2, "u16");
    if (contour > 0 && last <= ends[contour - 1]!)
      throw new ImportFault(
        `glyf[${span.glyph}]`,
        `Contour ${contour} ends at point ${last}, not past the ${ends[contour - 1]} of the one before.`,
      );
    ends.push(last);
  }
  const points: number = ends[count - 1]! + 1;
  const instructions: number = at(span, offset + count * 2, 2, "u16");
  let cursor: number = offset + count * 2 + 2 + instructions;

  // Flags, with bit 3 repeating a flag the following byte's count of times.
  const flags: number[] = [];
  while (flags.length < points) {
    const flag: number = at(span, cursor++, 1, "u8");
    flags.push(flag);
    if ((flag & 0x08) !== 0) {
      const repeat: number = at(span, cursor++, 1, "u8");
      for (let r: number = 0; r < repeat && flags.length < points; ++r)
        flags.push(flag);
    }
  }

  // Coordinates are deltas: a short delta is one unsigned byte signed by the
  // "same" bit, a long one an i16, and "same" without "short" repeats the last.
  function axis(short: number, same: number): number[] {
    const values: number[] = [];
    let value: number = 0;
    for (const flag of flags) {
      if ((flag & short) !== 0) {
        const delta: number = at(span, cursor++, 1, "u8");
        value += (flag & same) !== 0 ? delta : -delta;
      } else if ((flag & same) === 0) {
        value += at(span, cursor, 2, "i16");
        cursor += 2;
      }
      values.push(value);
    }
    return values;
  }
  const xs: number[] = axis(0x02, 0x10);
  const ys: number[] = axis(0x04, 0x20);
  return {
    points: xs.map(
      (x: number, index: number): IGlyphOutline["points"][number] => ({
        point: [x, ys[index]!],
        on: (flags[index]! & 1) !== 0,
      }),
    ),
    ends,
    depth: 0,
    origin,
  };
}
