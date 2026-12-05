/**
 * The turns a grasp's search tries by default, degrees: a quarter turn either
 * way in steps of 15.
 */
export const HUMAN_GRASP_TURNS: readonly number[] = Array.from(
  { length: 13 },
  (_: unknown, i: number): number => -90 + 15 * i,
);
