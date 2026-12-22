/**
 * The faces of a box, counter-clockwise seen from outside, in the order +x, -x,
 * +y, -y, +z, -z. Bits 1, 2 and 4 of a corner are its signs along x, y and z.
 */
export const SEPARATION_BOX_LOOPS: readonly (readonly number[])[] = [
  [1, 3, 7, 5],
  [0, 4, 6, 2],
  [2, 6, 7, 3],
  [0, 1, 5, 4],
  [4, 5, 7, 6],
  [0, 2, 3, 1],
];
