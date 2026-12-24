import { preparePivotGate } from "./preparePivotGate";

/**
 * Run partial-pivot Gaussian elimination on `matrix` in place.
 *
 * Afterwards the upper triangle holds the reduced system, and the entries below
 * the diagonal hold the row factors for replay on later right-hand sides.
 *
 * `columns` counts the entries updated per row, including any augmented column.
 * Returns false when a pivot is no greater than what rounding leaves of zero,
 * and at every column without an entry. Moves `order` along with the rows when
 * given.
 */
export function eliminateDenseRows(
  matrix: number[][],
  columns: number,
  order?: number[],
): boolean {
  const size: number = matrix.length;
  const stands: (pivot: number, taken: number) => boolean =
    preparePivotGate(size);
  for (let column: number = 0; column < size; ++column) {
    let pivot: number = column;
    for (let row: number = column + 1; row < size; ++row)
      if (Math.abs(matrix[row]![column]!) > Math.abs(matrix[pivot]![column]!))
        pivot = row;
    const lead: number[] = matrix[pivot]!;
    let taken: number = 0;
    for (let prior: number = 0; prior < column; ++prior)
      taken += Math.abs(lead[prior]! * matrix[prior]![column]!);
    if (!stands(lead[column]!, taken)) return false;
    [matrix[column], matrix[pivot]] = [lead, matrix[column]!];
    if (order !== undefined)
      [order[column], order[pivot]] = [order[pivot]!, order[column]!];
    for (let row: number = column + 1; row < size; ++row) {
      const entries: number[] = matrix[row]!;
      const factor: number = entries[column]! / lead[column]!;
      entries[column] = factor;
      for (let entry: number = column + 1; entry < columns; ++entry)
        entries[entry]! -= factor * lead[entry]!;
    }
  }
  return true;
}
