/**
 * The three tetrahedra of a prism, turning alike. The corners 0 to 2 are one end and 3 to 5
 * the other, and every side quad is cut from its earlier corner at the first end to its later
 * one at the second.
 */
export const PRISM_TETRAHEDRA: readonly (readonly number[])[] = [
  [0, 1, 2, 5],
  [0, 4, 1, 5],
  [0, 3, 4, 5],
];
