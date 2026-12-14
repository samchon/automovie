/*
 * A box's faces by corner, counter-clockwise from outside, in -X, +X, -Y, +Y,
 * -Z, +Z order.
 */
export const BOX_FACES: readonly (readonly [number, number, number, number])[] = [
  [0, 4, 6, 2],
  [1, 3, 7, 5],
  [0, 1, 5, 4],
  [2, 6, 7, 3],
  [0, 2, 3, 1],
  [4, 5, 7, 6],
];
