/**
 * Prepare back substitution on a reduced matrix, reading its upper triangle.
 *
 * Without `right`, the solver reads the right side from the matrix's augmented
 * last column.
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
