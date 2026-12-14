/** Read segment `k`'s value step, 0 beyond an open profile's ends. */
export function tensionSegmentRise(
  ys: ArrayLike<number>,
  n: number,
  segments: number,
  period: number,
  k: number,
): number {
  return period === 0 && (k < 0 || k >= segments)
    ? 0
    : Math.abs(ys[(((k + 1) % n) + n) % n]! - ys[((k % n) + n) % n]!);
}
