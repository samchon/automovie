import { eliminateDenseRows } from "./eliminateDenseRows";
import { prepareBackSubstituteDense } from "./prepareBackSubstituteDense";
/**
 * Factor a square matrix once for repeated right sides by partial-pivot
 * Gaussian elimination.
 *
 * The solver replays the row order and factors on a copy of each right side,
 * with arithmetic identical to an augmented solve. It owns a copy of the
 * coefficients, so a later edit of `rows` needs a new preparation. Returns null
 * when a pivot is no greater than what rounding leaves of zero. That is no rank
 * certificate.
 */
export function prepareDenseSolver(
  rows: readonly (readonly number[])[],
): ((right: readonly number[]) => number[]) | null {
  const size: number = rows.length;
  const matrix: number[][] = rows.map((row: readonly number[]): number[] => [
    ...row,
  ]);
  const order: number[] = rows.map((_, index: number): number => index);
  if (!eliminateDenseRows(matrix, size, order)) return null;
  const substitute: (right?: readonly number[]) => number[] =
    prepareBackSubstituteDense(matrix);
  return (right: readonly number[]): number[] => {
    const column: number[] = order.map((from: number): number => right[from]!);
    for (let index: number = 0; index < size; ++index)
      for (let row: number = index + 1; row < size; ++row)
        column[row]! -= matrix[row]![index]! * column[index]!;
    return substitute(column);
  };
}
