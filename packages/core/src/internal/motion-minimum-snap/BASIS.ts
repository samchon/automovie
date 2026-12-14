/**
 * Columns of the unit-interval inverse endpoint constraint matrix `A⁻¹`.
 * Coefficients ascend from the constant term. The local position at the
 * first key is zero, so its basis column is omitted. The remaining columns
 * are in endpoint and derivative order. Richter, Bry and Roy, equations 7
 * and 10.
 */
export const BASIS: readonly (readonly number[])[] = [
  [0, 1, 0, 0, -20, 45, -36, 10],
  [0, 0, 1 / 2, 0, -5, 10, -15 / 2, 2],
  [0, 0, 0, 1 / 6, -2 / 3, 1, -2 / 3, 1 / 6],
  [0, 0, 0, 0, 35, -84, 70, -20],
  [0, 0, 0, 0, -15, 39, -34, 10],
  [0, 0, 0, 0, 5 / 2, -7, 13 / 2, -2],
  [0, 0, 0, 0, -1 / 6, 1 / 2, -1 / 2, 1 / 6],
];
