/**
 * A span carried smoothly to a limit: unchanged up to `from`, then the
 * exponential approach `limit - w exp(-(d - from) / w)` with `w = limit -
 * from`, which meets the identity there with the same value and slope and
 * never passes the limit, so the reached point's velocity never jumps. It is
 * the soft reach of ozz-animation's two-bone IK (ozz-animation 744eb9d,
 * `src/animation/runtime/ik_two_bone_job.cc`, `SoftenTarget`: `da + ds - ds
 * ratio` with `alpha = (d - da) / ds`), with the exponential its `ratio`
 * approximates by `3^4 / (alpha + 3)^4`.
 * Parameter from: Where saturation begins, metres, below `limit`.
 * Parameter limit: The span never passed, metres.
 * Returns: The reached span of an asked one, metres.
 */
export function prepareWalkReachSwingSaturate(
  from: number,
  limit: number,
): (d: number) => number {
  const w: number = limit - from;
  return (d: number): number =>
    d <= from || w <= 0
      ? Math.min(d, limit)
      : limit - w * Math.exp(-(d - from) / w);
}
