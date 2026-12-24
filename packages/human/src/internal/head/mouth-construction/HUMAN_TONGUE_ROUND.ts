/**
 * Corners of a tongue sketch, as shares of its half width and of its rise or
 * depth. ESTIMATE: 0.72 is slightly fuller than round.
 */
export const HUMAN_TONGUE_ROUND: readonly (readonly [across: number, up: number])[] = [
  [1, 0],
  [0.72, 0.72],
  [0, 1],
  [-0.72, 0.72],
  [-1, 0],
  [-0.72, -0.72],
  [0, -1],
  [0.72, -0.72],
];
