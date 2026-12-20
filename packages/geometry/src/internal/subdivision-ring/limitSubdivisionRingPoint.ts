/*
 * Point `i` of a packed ring array, wrapping around the ring's edge count.
 */
export function limitSubdivisionRingPoint(
  packed: readonly number[],
  i: number,
): number[] {
  const count: number = packed.length / 3;
  const at: number = i % count;
  return packed.slice(at * 3, at * 3 + 3);
}
