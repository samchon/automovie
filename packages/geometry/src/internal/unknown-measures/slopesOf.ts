import type { ReadRows } from "./ReadRows";

/** A power of two near the cube root of the rounding, where a central difference is best. */
const STEP: number = 1 / 0x20000;

/**
 * The change of each row with each value, by central differences inside 0 to 1. A side
 * on which a place cannot be read gives way to the other one.
 */
export function slopesOf(
  read: ReadRows,
  at: readonly number[],
  rows: readonly number[],
): number[][] {
  const slopes: number[][] = rows.map(() => []);
  for (const [k, value] of at.entries()) {
    const low: number = Math.max(0, value - STEP);
    const high: number = Math.min(1, value + STEP);
    const before = low < value ? read(moved(k, low)) : null;
    const after = high > value ? read(moved(k, high)) : null;
    const span: number = (after ? high : value) - (before ? low : value);
    for (const [i, own] of rows.entries())
      slopes[i]!.push(span ? ((after?.[i] ?? own) - (before?.[i] ?? own)) / span : 0);
  }
  return slopes;

  function moved(k: number, to: number): readonly number[] {
    return at.map((value, i) => (i === k ? to : value));
  }
}
