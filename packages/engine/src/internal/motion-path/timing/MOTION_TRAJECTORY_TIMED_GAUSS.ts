/**
 * Gauss-Legendre nodes on [-1, 1] and their weights, five points: exact for
 * polynomials to degree nine.
 */
export const MOTION_TRAJECTORY_TIMED_GAUSS: readonly (readonly [number, number])[] = [
  [0, 128 / 225],
  [
    -Math.sqrt(5 - 2 * Math.sqrt(10 / 7)) / 3,
    (322 + 13 * Math.sqrt(70)) / 900,
  ],
  [
    Math.sqrt(5 - 2 * Math.sqrt(10 / 7)) / 3,
    (322 + 13 * Math.sqrt(70)) / 900,
  ],
  [
    -Math.sqrt(5 + 2 * Math.sqrt(10 / 7)) / 3,
    (322 - 13 * Math.sqrt(70)) / 900,
  ],
  [
    Math.sqrt(5 + 2 * Math.sqrt(10 / 7)) / 3,
    (322 - 13 * Math.sqrt(70)) / 900,
  ],
];
