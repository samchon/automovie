/**
 * The six Leibniz terms of a 3x3 determinant: three row-major indices and a
 * sign.
 */
export const DETERMINANT_PRODUCTS: readonly (readonly [
  number,
  number,
  number,
  number,
])[] = [
  [0, 4, 8, 1],
  [1, 5, 6, 1],
  [2, 3, 7, 1],
  [2, 4, 6, -1],
  [1, 3, 8, -1],
  [0, 5, 7, -1],
];

