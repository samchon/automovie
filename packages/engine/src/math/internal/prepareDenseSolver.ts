import { prepareBackSubstituteDense } from "./prepareBackSubstituteDense";
import { eliminateDenseRows } from "./eliminateDenseRows";
import { largestDenseEntry } from "./largestDenseEntry";

/*
 * Factor an unchanged square matrix for repeated right-hand sides using
 * partial-pivot Gaussian elimination. Inputs must be finite, square and
 * consistently scaled with representable intermediate arithmetic. A pivot no
 * greater than 1e-14 times the largest original entry returns null, the
 * existing dense solver's rejection rule rather than a rank certificate.
 *
 * The returned solver replays the same row swaps and elimination factors on
 * each copied right-hand side, then performs back substitution in descending
 * row order. Its arithmetic for every right-hand side is the augmented Gaussian
 * solve's original arithmetic, including strict pivot ties and subtraction
 * order. The source matrix may change after preparation because the factor owns
 * its copied coefficients; prepare again to adopt changes.
 * Parameter rows: Matrix entries by rows, not modified.
 * Returns: A solver returning fresh solution arrays, or null at the pivot gate.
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
