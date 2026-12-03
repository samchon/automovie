import { prepareBackSubstituteDense } from "./prepareBackSubstituteDense";
import { eliminateDenseRows } from "./eliminateDenseRows";
import { largestDenseEntry } from "./largestDenseEntry";

/*
 * Solve one square system without allocating retained factors or a solver
 * closure. The same scaled premises and strict pivot refusal apply.
 *
 * The actual RHS is copied as one augmented column and participates in each
 * original row update before descending substitution. Pivot ties, rejection,
 * update and subtraction order match repeated preparation's common numerical
 * owner. O(N^3) work and one O(N^2) matrix retain no factor rows, pivots,
 * closure or prior solution. Augmented rows release on return/refusal; only
 * the fresh O(N) solution escapes.
 */
export function solveDenseSystem(
  rows: readonly (readonly number[])[],
  right: readonly number[],
): number[] | null {
  const matrix: number[][] = rows.map(
    (row: readonly number[], index: number): number[] => [
      ...row,
      right[index]!,
    ],
  );
  return eliminateDenseRows(matrix, rows.length + 1, largestDenseEntry(rows))
    ? prepareBackSubstituteDense(matrix)()
    : null;
}
