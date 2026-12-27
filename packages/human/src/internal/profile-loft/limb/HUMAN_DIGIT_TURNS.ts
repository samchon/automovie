/** Directions round a digit in degrees, fine enough for the fold round the nail. */
export const HUMAN_DIGIT_TURNS: readonly number[] = Array.from(
  { length: 48 },
  (_, i) => 360 * i / 48,
);
