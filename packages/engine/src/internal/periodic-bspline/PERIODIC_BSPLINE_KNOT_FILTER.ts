/** Weights of the inverse knot filter by distance. */
export const PERIODIC_BSPLINE_KNOT_FILTER: number[] = Array.from(
  { length: 33 },
  (_: unknown, k: number): number => Math.sqrt(3) * (Math.sqrt(3) - 2) ** k,
);
