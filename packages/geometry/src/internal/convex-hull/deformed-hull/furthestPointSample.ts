/**
 * Deterministic furthest-point subsample of packed 3D points (`[x0, y0, z0, ...]`),
 * starting from index 0 and breaking ties by lowest index.
 *
 * Ported from `google/GNM` (`786bc242b0c3`, Apache-2.0,
 * `gnm/prediction/fitter/losses/convex_hull.py:103-112`).
 *
 * @reference [GNM](https://github.com/google/GNM): the furthest-point sampling
 */
export function furthestPointSample(
  points: Float64Array | Float32Array,
  count: number,
): Int32Array {
  const total: number = (points.length / 3) | 0;
  const target: number = Math.max(0, Math.min(total, count | 0));
  const selected: Int32Array = new Int32Array(target);
  if (target === 0) return selected;

  const minDistSq: Float64Array = new Float64Array(total);
  minDistSq.fill(Infinity);

  let current: number = 0;
  for (let step: number = 0; step < target; ++step) {
    selected[step] = current;
    if (step === target - 1) break;
    const co: number = 3 * current;
    const cx: number = points[co]!;
    const cy: number = points[co + 1]!;
    const cz: number = points[co + 2]!;

    let next: number = 0;
    let bestDistSq: number = -1;
    for (let i: number = 0; i < total; ++i) {
      const io: number = 3 * i;
      const dx: number = points[io]! - cx;
      const dy: number = points[io + 1]! - cy;
      const dz: number = points[io + 2]! - cz;
      const dSq: number = dx * dx + dy * dy + dz * dz;
      const clamped: number = dSq < minDistSq[i]! ? dSq : minDistSq[i]!;
      minDistSq[i] = clamped;
      if (clamped > bestDistSq) {
        bestDistSq = clamped;
        next = i;
      }
    }
    current = next;
  }

  return selected;
}
