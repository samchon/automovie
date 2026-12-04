/**
 * Compute the determinant of a three-by-three matrix given as three rows.
 *
 * The first row's cofactor expansion is evaluated in one fixed order, so
 * every caller rounds identically, including Cramer's-rule solvers that
 * replace one column. The rows are only read. Nothing is validated: a missing
 * entry, a nonfinite entry or overflow propagates through binary64
 * arithmetic, and conditioning or near-zero refusal stays with the caller.
 *
 * @param rows Three rows of at least three entries each.
 * @returns The determinant in the product of the entries' units.
 */
export function determinantOfRows(
  rows: readonly (readonly number[])[],
): number {
  return (
    rows[0]![0]! *
      (rows[1]![1]! * rows[2]![2]! - rows[1]![2]! * rows[2]![1]!) -
    rows[0]![1]! *
      (rows[1]![0]! * rows[2]![2]! - rows[1]![2]! * rows[2]![0]!) +
    rows[0]![2]! * (rows[1]![0]! * rows[2]![1]! - rows[1]![1]! * rows[2]![0]!)
  );
}
