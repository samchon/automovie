/**
 * A one-sided bump on [0, 1]: zero with zero slope at both ends, one at
 * `apex` with zero slope there, `(1 - r^2)^2` of the distance r from the
 * apex in each side's own length.
 */
export function humanLegReliefWindowBump(u: number, apex: number): number {
  const r: number = u < apex ? (apex - u) / apex : (u - apex) / (1 - apex);
  return r >= 1 ? 0 : (1 - r * r) ** 2;
}
