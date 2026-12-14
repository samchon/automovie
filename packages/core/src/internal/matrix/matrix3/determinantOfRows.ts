/**
 * Compute the determinant of a 3x3 matrix from its rows.
 *
 * Expands cofactors along the first row in one fixed order, so every caller,
 * including Cramer's-rule solvers, rounds identically. Refusing a near-zero
 * determinant stays with the caller.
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
