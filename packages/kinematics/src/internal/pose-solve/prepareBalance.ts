import { factorRows } from "./factorRows";

/**
 * Prepare the matrix `N W^-1 N^T` of some rows `N` over the free unknowns with weights `W`.
 *
 * It is as large as the rows are many, which is less than the unknowns in most poses.
 */
export function prepareBalance(
  rows: readonly Float64Array[],
  weights: Float64Array,
  free: Uint8Array,
): IBalance {
  const count: number = rows.length;
  const eased: readonly Float64Array[] = rows.map((row: Float64Array) =>
    row.map((change: number, unknown: number): number => (free[unknown] === 1
      ? change / weights[unknown]!
      : 0)),
  );
  const matrix: Float64Array = new Float64Array(count * count);
  for (let row: number = 0; row < count; ++row)
    for (let column: number = 0; column <= row; ++column) {
      let sum: number = 0;
      for (let unknown: number = 0; unknown < weights.length; ++unknown)
        sum += rows[row]![unknown]! * eased[column]![unknown]!;
      matrix[count * row + column] = sum;
      matrix[count * column + row] = sum;
    }
  const { repeats, solve } = factorRows(matrix, count);
  const pull = (loads: Float64Array): Float64Array => {
    const moved: Float64Array = new Float64Array(weights.length);
    eased.forEach((row: Float64Array, index: number): void => {
      const load: number = loads[index]!;
      if (load !== 0)
        for (
        let unknown: number = 0;
        unknown < moved.length;
        ++unknown
      )
        moved[unknown] = moved[unknown]! + load * row[unknown]!;
    });
    return moved;
  };
  return { repeats, load: solve, pull };
}

/** How some rows pull at the unknowns that are free. */
interface IBalance {
  /** Which rows repeat others. */
  readonly repeats: Uint8Array;

  /** Loads of the rows that change their values by `right` with the least weighted squares. */
  readonly load: (right: Float64Array) => Float64Array;

  /** The unknowns that some loads give, 0 for one that is not free. */
  readonly pull: (loads: Float64Array) => Float64Array;
}
