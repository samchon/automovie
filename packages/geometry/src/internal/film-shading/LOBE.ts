/*
 * Cosine-lobe convolution of bands 0, 1 and 2: π, 2π/3 and π/4 (Ramamoorthi and
 * Hanrahan 2001, equation 8).
 */
export const LOBE: readonly number[] = [
  Math.PI,
  (2 * Math.PI) / 3,
  (2 * Math.PI) / 3,
  (2 * Math.PI) / 3,
  Math.PI / 4,
  Math.PI / 4,
  Math.PI / 4,
  Math.PI / 4,
  Math.PI / 4,
];
