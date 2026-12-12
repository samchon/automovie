/**
 * Preserve the closed fissure when transferring a bilabial stop.
 *
 * Match opposite lips by mutual nearest lateral position at rest. A
 * classified corner is unmatched because its neighbour already has a
 * closer partner. A corner with zero side is absent from both lists.
 * Project the two carried shifts onto their equality constraint by taking
 * the mean. This is the least-squares change that retains their resting
 * clearance. The two end columns each have one vertex and need no repair.
 * Apply this before the lining follows the lips and the joint is factored out.
 */
export function closeHumanBilabialRim(
  positions: ArrayLike<number>,
  sides: Int8Array,
  shifts: Float64Array,
  support: Uint8Array,
  vertices: number[],
): void {
  const upper: number[] = [];
  const lower: number[] = [];
  for (let v: number = 0; v < sides.length; ++v)
    if (sides[v] !== 0) (sides[v] === 1 ? upper : lower).push(v);
  if (upper.length === 0 || lower.length === 0) return;
  function partner(v: number, opposite: number[]): number {
    const z: number = positions[3 * v + 2]!;
    let best: number = opposite[0]!;
    for (const other of opposite)
      if (Math.abs(positions[3 * other + 2]! - z) < Math.abs(positions[3 * best + 2]! - z))
        best = other;
    return best;
  }
  const moved: Set<number> = new Set(vertices);
  for (const a of upper) {
    const b: number = partner(a, lower);
    if (partner(b, upper) !== a) continue;
    for (let k: number = 0; k < 3; ++k) {
      const mean: number = (shifts[3 * a + k]! + shifts[3 * b + k]!) / 2;
      shifts[3 * a + k] = mean;
      shifts[3 * b + k] = mean;
    }
    for (const v of [a, b])
      if (support[v] === 0 && !moved.has(v)) vertices.push(v);
  }
}
