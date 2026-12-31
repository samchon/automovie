import type { IAutoMovieWorkObserver } from "@automovie/interface";

/**
 * Solve a small system by elimination with the greatest pivot of each column.
 *
 * @param rows One row for each equation. It is overwritten.
 * @param right The right sides, one list for each equation. It is overwritten.
 * @param band Number of diagonals on either side of the main one, absent for a full matrix.
 *   Store column c at c modulo (3 * band + 1) within each row. A pivot can move up by
 *   at most one band, so the upper part needs twice the original band.
 * @param work Charged the greatest number of products of each column and each unknown before they are formed.
 * @returns The unknowns with one number for each right side, or the number of the unknown
 *   that the equations leave open.
 *
 * @reference LAPACK 3.12.1, [DGBTF2](https://github.com/Reference-LAPACK/lapack/blob/v3.12.1/SRC/dgbtf2.f#L181-L259).
 *   The same pivot and fill bounds, with rows kept together and the right sides reduced in place.
 */
export function solveSizes(
  rows: number[][],
  right: Float64Array[],
  band?: number,
  work?: IAutoMovieWorkObserver,
): readonly Float64Array[] | number {
  const count: number = rows.length;
  const sides: number = right[0]?.length ?? 0;
  const lower: number = band ?? count;
  const upper: number = 2 * lower;
  const width: number = band === undefined ? count : 3 * band + 1;
  for (let column: number = 0; column < count; ++column) {
    const slot: number = column % width;
    const end: number = Math.min(count, column + lower + 1);
    const stop: number = Math.min(count, column + upper + 1);
    work?.debit("operations", (end - column) * (stop - column + sides));
    let pivot: number = column;
    for (let row: number = column + 1; row < end; ++row)
      if (Math.abs(rows[row]![slot]!) > Math.abs(rows[pivot]![slot]!))
        pivot = row;
    const size = Math.abs(rows[pivot]![slot]!);
    if (size < LEAST_PIVOT) return column;
    [rows[column], rows[pivot]] = [rows[pivot]!, rows[column]!];
    [right[column], right[pivot]] = [right[pivot]!, right[column]!];
    for (let row: number = column + 1; row < end; ++row) {
      const factor: number = rows[row]![slot]! / rows[column]![slot]!;
      // A row displaced by successive pivots can use this slot for a later column.
      rows[row]![slot] = 0;
      if (factor === 0) continue;
      for (let c: number = column + 1; c < stop; ++c) {
        const at: number = c % width;
        rows[row]![at] = rows[row]![at]! - factor * rows[column]![at]!;
      }
      const targetRow: Float64Array = right[row]!;
      const pivotRow: Float64Array = right[column]!;
      for (let c: number = 0; c < targetRow.length; ++c)
        targetRow[c] = targetRow[c]! - factor * pivotRow[c]!;
    }
  }
  for (let row: number = count - 1; row >= 0; --row) {
    const targetRow: Float64Array = right[row]!;
    const stop: number = Math.min(count, row + upper + 1);
    work?.debit("operations", (stop - row) * sides);
    for (let c: number = row + 1; c < stop; ++c) {
      const entry: number = rows[row]![c % width]!;
      if (entry !== 0) {
        const solvedRow: Float64Array = right[c]!;
        for (let side: number = 0; side < targetRow.length; ++side)
          targetRow[side] = targetRow[side]! - entry * solvedRow[side]!;
      }
    }
    const diag: number = rows[row]![row % width]!;
    for (let side: number = 0; side < targetRow.length; ++side)
      targetRow[side] = targetRow[side]! / diag;
  }
  return right;
}

/**
 * Least pivot of the system, whose entries are shares of a step. Below it the targets no
 * longer decide the sizes: a rounding of 1e-16 would come out as 1e-10 of the way.
 */
const LEAST_PIVOT = 1e-6;
