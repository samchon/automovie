import { normalise } from "./normalise";
import { refineEigenmask } from "./refineEigenmask";

/**
 * Find the left eigenvector of a matrix's largest eigenvalue that a mask holds,
 * at unit length.
 *
 * The matrix is squared again and again, so the powers that the mask passes
 * double each time and the other eigenvectors vanish as fast as the ratio of
 * two eigenvalues to that power. Squaring also doubles the relative rounding of
 * the matrix. The search ends where the mask moves no more than that rounding,
 * and the matrix itself then brings the mask onto its eigenvector.
 */
export function settleEigenmask(
  start: readonly number[],
  matrix: readonly (readonly number[])[],
): number[] {
  let mask: number[] = normalise(start);
  let power: readonly (readonly number[])[] = matrix;
  for (
    let rounding: number = start.length * Number.EPSILON;
    ;
    rounding *= 2
  ) {
    const next: number[] = normalise(times(mask, power));
    const moved: number = next.reduce(
      (most: number, x: number, i: number): number =>
        Math.max(most, Math.abs(x - mask[i]!)),
      0,
    );
    mask = next;
    if (moved <= rounding) return refineEigenmask(mask, matrix);
    const square: number[][] = power.map((row: readonly number[]): number[] =>
      times(row, power),
    );
    // Only the direction matters, and the largest weight at one keeps the
    // powers within the numbers.
    const largest: number = square.reduce(
      (most: number, row: number[]): number =>
        row.reduce((m: number, x: number): number => Math.max(m, Math.abs(x)), most),
      0,
    );
    power = square.map((row: number[]): number[] =>
      row.map((x: number): number => x / largest),
    );
  }
}

/** A row of weights carried through a matrix. */
function times(
  row: readonly number[],
  matrix: readonly (readonly number[])[],
): number[] {
  const out: number[] = new Array<number>(row.length).fill(0);
  row.forEach((weight: number, i: number): void => {
    if (weight === 0) return;
    for (let j: number = 0; j < out.length; ++j)
      out[j]! += weight * matrix[i]![j]!;
  });
  return out;
}
