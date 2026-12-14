import { eliminateDenseRows } from "./eliminateDenseRows";
import { largestDenseEntry } from "./largestDenseEntry";
import { prepareBackSubstituteDense } from "./prepareBackSubstituteDense";

/**
 * Solve one square system by augmented partial-pivot Gaussian elimination.
 *
 * Matches `prepareDenseSolver` bit for bit without retaining factors, and
 * returns null at the same pivot gate.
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
