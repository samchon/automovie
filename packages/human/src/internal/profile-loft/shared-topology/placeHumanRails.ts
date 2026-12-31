import { findRowByPlace } from "./findRowByPlace";

/** Allocate the same strip IDs to the measured landmarks on every cast. */
export function placeHumanRails(
  places: readonly number[],
  marks: readonly (readonly [number, number])[],
): Float64Array {
  const rows: Float64Array = new Float64Array(marks.at(-1)![0] + 1);
  for (let i: number = 1; i < marks.length; ++i) {
    const [a, start] = marks[i - 1]!;
    const [b, end] = marks[i]!;
    for (let j: number = a; j <= b; ++j)
      rows[j] = findRowByPlace(places, j === b ? end : start + (end - start) * ((j - a) / (b - a)));
  }
  return rows;
}
