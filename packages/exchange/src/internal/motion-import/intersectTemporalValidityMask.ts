/**
 * Intersect a per-frame boolean validity mask over `order` consecutive
 * temporal steps so finite-difference residuals of order `k` only evaluate
 * windows where every participating frame is valid.
 *
 * Strictly for external mocap/video adoption — never applied to deterministic
 * authored motions.
 *
 * Ported from google/GNM commit `786bc242b0c37c40009c585baf5de4a3ee1c4539`
 * (`gnm/prediction/fitter/losses/temporal.py:450-461`,
 * `_intersect_temporal_mask`, Apache-2.0).
 */
export function intersectTemporalValidityMask(
  mask: readonly boolean[],
  order: number,
): boolean[] {
  if (!Number.isInteger(order) || order < 0)
    throw new RangeError(`order must be a non-negative integer, got ${order}.`);
  if (mask.length <= order) return [];
  let current: boolean[] = [...mask];
  for (let step: number = 0; step < order; ++step) {
    const next: boolean[] = new Array<boolean>(current.length - 1);
    for (let i: number = 0; i < next.length; ++i) {
      next[i] = Boolean(current[i] && current[i + 1]);
    }
    current = next;
  }
  return current;
}
