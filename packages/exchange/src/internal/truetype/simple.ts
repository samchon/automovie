import type { IAutoMovieFontSegment } from "@automovie/interface";

import type { IOutlinePoint } from "./IOutlinePoint";
import type { ISpan } from "./ISpan";
import { at } from "./at";
import { quadratics } from "./quadratics";

/**
 * Decode a simple glyph's contours.
 */
export function simple(
  span: ISpan,
  offset: number,
  count: number,
): IAutoMovieFontSegment[][] {
  if (count === 0) return [];
  const ends: number[] = [];
  for (let contour: number = 0; contour < count; ++contour) {
    const last: number = at(span, offset + contour * 2, 2, "u16");
    if (contour > 0 && last <= ends[contour - 1]!)
      throw new Error(
        `TrueType glyph ${span.glyph} contour end points must increase`,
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

  const contours: IAutoMovieFontSegment[][] = [];
  let first: number = 0;
  for (const last of ends) {
    const ring: IOutlinePoint[] = [];
    for (let index: number = first; index <= last; ++index)
      ring.push({
        point: [xs[index]!, ys[index]!],
        on: (flags[index]! & 1) !== 0,
      });
    first = last + 1;
    const segments: IAutoMovieFontSegment[] = quadratics(ring);
    if (segments.length > 0) contours.push(segments);
  }
  return contours;
}
