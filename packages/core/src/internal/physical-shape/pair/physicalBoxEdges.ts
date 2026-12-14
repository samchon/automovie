/**
 * A box's twelve edges as corner index pairs.
 *
 * Corner bits select the positive X, Y and Z half-extents.
 */
export const physicalBoxEdges: readonly (readonly [number, number])[] = [
  [0, 4],
  [0, 2],
  [0, 1],
  [1, 5],
  [1, 3],
  [2, 3],
  [2, 6],
  [4, 6],
  [4, 5],
  [3, 7],
  [5, 7],
  [6, 7],
];
