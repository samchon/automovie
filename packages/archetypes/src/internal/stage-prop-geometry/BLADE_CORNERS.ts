/** The corners of a four-edged blade and the middles of its faces counterclockwise, along Z and X. */
export const BLADE_CORNERS: readonly (readonly [z: number, x: number])[] = [
  [1, 0],
  [1, 1],
  [0, 1],
  [-1, 1],
  [-1, 0],
  [-1, -1],
  [0, -1],
  [1, -1],
];
