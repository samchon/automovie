/**
 * The gap between two intervals along one axis, zero where they overlap.
 */
export function intervalGap(
  amin: number,
  amax: number,
  bmin: number,
  bmax: number,
): number {
  if (amin > bmax) return bmax - amin;
  if (bmin > amax) return amax - bmin;
  return 0;
}
