import { eliminateDenseRows } from "./eliminateDenseRows";
import { largestDenseEntry } from "./largestDenseEntry";
import { prepareBackSubstituteDense } from "./prepareBackSubstituteDense";

/**
 * Factor a square matrix once for repeated right sides by partial-pivot
 * Gaussian elimination.
 *
 * The solver replays the row swaps and multipliers on a copy of each right
 * side, with arithmetic identical to an augmented solve. It owns a copy of the
 * coefficients, so a later edit of `rows` needs a new preparation. Returns null
 * when a pivot is no greater than 1e-14 times the largest entry; that gate is
 * no rank certificate.
 */
export function prepareDenseSolver(
  rows: readonly (readonly number[])[],
): ((right: readonly number[]) => number[]) | null {
  const size: number = rows.length;
  const matrix: number[][] = rows.map((row: readonly number[]): number[] => [
    ...row,
  ]);
  const pivots: number[] = [];
  const factors: number[][] = [];
  if (
    !eliminateDenseRows(matrix, size, largestDenseEntry(rows), pivots, factors)
  )
    return null;

  const substitute: (right?: readonly number[]) => number[] =
    prepareBackSubstituteDense(matrix);
  return (right: readonly number[]): number[] => {
    const column: number[] = [...right];
    for (let index: number = 0; index < size; ++index) {
      const pivot: number = pivots[index]!;
      [column[index], column[pivot]] = [column[pivot]!, column[index]!];
      const multipliers: number[] = factors[index]!;
      for (let row: number = index + 1; row < size; ++row)
        column[row]! -= multipliers[row - index - 1]! * column[index]!;
    }

    return substitute(column);
  };
}
