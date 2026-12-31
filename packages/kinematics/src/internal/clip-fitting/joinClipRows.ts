import type { IClipRow } from "./IClipRow";
import { prepareClipInterpolation } from "./prepareClipInterpolation";

/** The first of the four numbers of the root's attitude in an `IClipRow`. */
const TURN: number = 3;

/**
 * Read the cubics between two samples as a row of the numbers that are written.
 *
 * @param span Seconds between both.
 * @param elapsed Seconds since the first one.
 */
export function joinClipRows(a: IClipRow, b: IClipRow, span: number, elapsed: number): IClipRow {
  // Both signs of the four numbers are one attitude. The cubics take the nearer one.
  let dot: number = 0;
  for (let i: number = TURN; i < TURN + 4; ++i) dot += a.numbers[i]! * b.numbers[i]!;
  const sign: number = dot < 0 ? -1 : 1;
  const read = prepareClipInterpolation(span, elapsed);
  const u: number = span === 0 ? 0 : elapsed / span;
  const chord: number = 6 * u * (1 - u);
  const first: number = (1 - u) * (1 - 3 * u);
  const last: number = u * (3 * u - 2);
  const numbers: Float64Array = new Float64Array(a.numbers.length);
  const slopes: Float64Array = new Float64Array(a.numbers.length);
  for (let i: number = 0; i < numbers.length; ++i) {
    const side: number = i >= TURN && i < TURN + 4 ? sign : 1;
    const end: number = side * b.numbers[i]!;
    const arrives: number = side * b.arriving[i]!;
    numbers[i] = read(a.numbers[i]!, a.leaving[i]!, end, arrives);
    slopes[i] = span === 0
      ? a.leaving[i]!
      : chord * (end - a.numbers[i]!) / span + first * a.leaving[i]! + last * arrives;
  }
  return { numbers, leaving: slopes, arriving: slopes };
}
