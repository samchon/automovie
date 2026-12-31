/** Directions of the points of a limb's sketch, in degrees. */
export const HUMAN_LIMB_DIRECTIONS: readonly number[] = Array.from(
  { length: 42 },
  (_, i) => 360 * i / 42,
);
