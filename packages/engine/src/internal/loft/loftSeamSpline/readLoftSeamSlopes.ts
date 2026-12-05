import { readLoftSeamCurvatures } from "./readLoftSeamCurvatures";

/** Read a cubic spline's slopes at its knots from its second derivatives. */
export function readLoftSeamSlopes(
  t: readonly number[],
  values: readonly (readonly number[])[],
  M: readonly (readonly number[])[] = readLoftSeamCurvatures(t, values),
): number[][] {
  const n: number = t.length;
  return t.map((_: number, i: number): number[] => {
    // Left end of the interval to the right, or right end of the last.
    const lo: number = Math.min(i, n - 2);
    const h: number = t[lo + 1]! - t[lo]!;
    return values[i]!.map((_v: number, col: number): number => {
      const secant: number = (values[lo + 1]![col]! - values[lo]![col]!) / h;
      return i === lo
        ? secant - (h * (2 * M[lo]![col]! + M[lo + 1]![col]!)) / 6
        : secant + (h * (M[lo]![col]! + 2 * M[lo + 1]![col]!)) / 6;
    });
  });
}
