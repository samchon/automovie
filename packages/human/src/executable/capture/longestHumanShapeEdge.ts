/**
 * Find the longest indexed triangle side without welding coincident corners.
 * The ends keep their original vertex numbers. The coordinates are metres.
 */
export function longestHumanShapeEdge(
  positions: ArrayLike<number>,
  indices: ArrayLike<number> | null,
): { readonly from: number; readonly to: number; readonly length: number } | undefined {
  const count: number = indices?.length ?? positions.length / 3;
  if (!count) return undefined;
  let from: number = 0;
  let to: number = 0;
  let longest: number = -1;
  for (let i: number = 0; i < count; ++i) {
    const j: number = i % 3 === 2 ? i - 2 : i + 1;
    const a: number = indices ? indices[i]! : i;
    const b: number = indices ? indices[j]! : j;
    if (!Number.isInteger(a) || !Number.isInteger(b) || a < 0 || b < 0 ||
      3 * a + 2 >= positions.length || 3 * b + 2 >= positions.length)
      throw new RangeError(`Invalid edge from ${a} to ${b}.`);
    const x: number = positions[3 * a]! - positions[3 * b]!;
    const y: number = positions[3 * a + 1]! - positions[3 * b + 1]!;
    const z: number = positions[3 * a + 2]! - positions[3 * b + 2]!;
    const square: number = x * x + y * y + z * z;
    // Squaring a separation can overflow even when both endpoints fit.
    if (square === Infinity) throw new RangeError(`Invalid edge from ${a} to ${b}.`);
    if (square <= longest) continue;
    from = a;
    to = b;
    longest = square;
  }
  return { from, to, length: Math.sqrt(longest) };
}
