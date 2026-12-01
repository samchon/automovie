/*
 * One partial-pivot elimination, optionally recording factors for later
 * columns. Returns false at the pivot gate, which rejects a pivot no greater
 * than 1e-14 times the largest original entry.
 *
 * Assumption: `matrix` is a private copy, because rows are swapped and reduced
 * in place. Pivots are recorded when `pivots` is given and multipliers when
 * `factors` is given; the augmented solve passes neither and keeps no replay
 * state.
 */
export function eliminateDenseRows(
  matrix: number[][],
  columns: number,
  largest: number,
  pivots?: number[],
  factors?: number[][],
): boolean {
  const size: number = matrix.length;
  for (let column: number = 0; column < size; ++column) {
    let pivot: number = column;
    for (let row: number = column + 1; row < size; ++row)
      if (Math.abs(matrix[row]![column]!) > Math.abs(matrix[pivot]![column]!))
        pivot = row;
    if (Math.abs(matrix[pivot]![column]!) <= 1e-14 * largest) return false;
    pivots?.push(pivot);
    [matrix[column], matrix[pivot]] = [matrix[pivot]!, matrix[column]!];
    const multipliers: number[] | undefined =
      factors === undefined ? undefined : [];
    for (let row: number = column + 1; row < size; ++row) {
      const factor: number = matrix[row]![column]! / matrix[column]![column]!;
      multipliers?.push(factor);
      for (let entry: number = column; entry < columns; ++entry)
        matrix[row]![entry]! -= factor * matrix[column]![entry]!;
    }
    if (multipliers !== undefined) factors!.push(multipliers);
  }
  return true;
}
