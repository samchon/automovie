/**
 * Solve a small system by elimination with the greatest pivot of each column. An equation
 * without the unknown stays as it is, so a chain costs only its narrow band.
 *
 * @param rows One row for each equation. It is overwritten.
 * @param right The right sides, one list for each equation. It is overwritten.
 * @returns The unknowns with one number for each right side, or the number of the unknown
 *   that the equations leave open.
 */
export function solveSizes(
  rows: number[][],
  right: Float64Array[],
): readonly Float64Array[] | number {
  const count: number = rows.length;
  for (let column: number = 0; column < count; ++column) {
    let pivot: number = column;
    for (let row: number = column + 1; row < count; ++row)
      if (Math.abs(rows[row]![column]!) > Math.abs(rows[pivot]![column]!))
        pivot = row;
    if (Math.abs(rows[pivot]![column]!) < LEAST_PIVOT) return column;
    [rows[column], rows[pivot]] = [rows[pivot]!, rows[column]!];
    [right[column], right[pivot]] = [right[pivot]!, right[column]!];
    for (let row: number = column + 1; row < count; ++row) {
      const factor: number = rows[row]![column]! / rows[column]![column]!;
      if (factor === 0) continue;
      for (let c: number = column; c < count; ++c)
        rows[row]![c] = rows[row]![c]! - factor * rows[column]![c]!;
      right[row] =
        right[row]!.map((value, c) => value - factor * right[column]![c]!);
    }
  }
  for (let row: number = count - 1; row >= 0; --row) {
    for (let c: number = row + 1; c < count; ++c) {
      const entry: number = rows[row]![c]!;
      if (entry !== 0)
        right[row] =
          right[row]!.map((value, side) => value - entry * right[c]![side]!);
    }
    right[row] = right[row]!.map((value) => value / rows[row]![row]!);
  }
  return right;
}

/**
 * Least pivot of the system, whose entries are shares of a step. Below it the targets no
 * longer decide the sizes: a rounding of 1e-16 would come out as 1e-10 of the way.
 */
const LEAST_PIVOT = 1e-6;
