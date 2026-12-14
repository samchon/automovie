/*
 * Number of edges with positive sharpness.
 */
export function countSharp(sharpness: readonly number[]): number {
  return sharpness.reduce(
    (count: number, s: number): number => (s > 0 ? count + 1 : count),
    0,
  );
}
