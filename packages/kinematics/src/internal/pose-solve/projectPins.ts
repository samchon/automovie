import { RANKED_LIMITS } from "../ranked-program/RANKED_LIMITS";

/**
 * Factor frame constraints in weighted joint space. Nearly parallel pins
 * can have a distinct lateral direction even when their Gram matrix has
 * lost it to rounding. Orthogonalise twice on the original slopes. The
 * caller must check every original row, including dependent ones.
 */
export function projectPins(
  changes: readonly Float64Array[],
  weights: Float64Array,
  free: Uint8Array,
): (right: Float64Array) => Float64Array {
  const scale = weights.map((weight, i) => free[i] ? 1 / Math.sqrt(weight) : 0);
  const basis: { row: number; axis: Float64Array; length: number }[] = [];
  const dot = (a: Float64Array, b: Float64Array): number =>
    a.reduce((sum, value, i) => sum + value * b[i]!, 0);
  for (const [row, change] of changes.entries()) {
    const next = change.map((value, i) => value * scale[i]!);
    const original = Math.sqrt(dot(next, next));
    if (original === 0) continue;
    for (let pass = 0; pass < 2; ++pass)
      for (const { axis } of basis) {
        const amount = dot(next, axis);
        for (let i = 0; i < next.length; ++i)
          next[i] = next[i]! - amount * axis[i]!;
      }
    const length = Math.sqrt(dot(next, next));
    if (length <= RANKED_LIMITS.implied * original) continue;
    basis.push({ row, axis: next.map((value) => value / length), length });
  }
  return (right) => {
    const step = new Float64Array(weights.length);
    for (const { row, axis, length } of basis) {
      const amount = (right[row]! - dot(changes[row]!, step)) / length;
      for (let i = 0; i < step.length; ++i)
        step[i] = step[i]! + amount * axis[i]! * scale[i]!;
    }
    return step;
  };
}
