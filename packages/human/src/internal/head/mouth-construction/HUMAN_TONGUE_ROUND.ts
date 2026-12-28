/**
 * Corners of a tongue sketch, as shares of its half width and of its rise or
 * depth. The median sulcus separates the two halves of the dorsum.
 * Keep the measured height on either side and the original floor.
 * ESTIMATE: 0.72 is slightly fuller than round. A hollow of 6% of
 * the rise between crests at 32% of the half width scales with the tip.
 *
 * @reference StatPearls, Glossitis, Anatomy, https://www.ncbi.nlm.nih.gov/sites/books/NBK560627/
 */
export const HUMAN_TONGUE_ROUND: readonly (readonly [across: number, up: number])[] = [
  [1, 0],
  [0.72, 0.72],
  [0.32, 1],
  [0, 0.94],
  [-0.32, 1],
  [-0.72, 0.72],
  [-1, 0],
  [-0.72, -0.72],
  [0, -1],
  [0.72, -0.72],
];
