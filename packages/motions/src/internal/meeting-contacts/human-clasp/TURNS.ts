/**
 * The turns of a clasping hand about its palm's normal that choose
 * tries, degrees: half a quarter turn either way in steps of 7.5. A hand
 * turned farther than the wrist deviates is no longer offered along its
 * forearm, and the low elbow ends between two steps of 15 on the sweep's
 * bodies.
 */
export const TURNS: readonly number[] = Array.from(
  { length: 13 },
  (_: unknown, i: number): number => -45 + 7.5 * i,
);
