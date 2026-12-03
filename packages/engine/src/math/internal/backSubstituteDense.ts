/*
 * Prepare the descending substitution from either an augmented column or a replayed one.
 * With `right` omitted, the augmented last column of `matrix` is the right-hand
 * side; the matrix's upper triangle must already be reduced.
 */
export function prepareBackSubstituteDense(
  matrix: readonly (readonly number[])[],
): (right?: readonly number[]) => number[] {
  const size: number = matrix.length;
  return (right?: readonly number[]): number[] => {
    const solution: number[] = new Array<number>(size).fill(0);
    for (let row: number = size - 1; row >= 0; --row) {
      let sum: number = right === undefined ? matrix[row]![size]! : right[row]!;
      for (let entry: number = row + 1; entry < size; ++entry)
        sum -= matrix[row]![entry]! * solution[entry]!;
      solution[row] = sum / matrix[row]![row]!;
    }
    return solution;
  };
}
