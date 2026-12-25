/**
 * Whether two unit quaternions turn alike, whatever their sign.
 *
 * The angle between them is `2 * atan2(length(d.xyz), abs(d.w))` with
 * `d = conjugate(e) * q`, which stays exact near zero, where the cosine of the
 * half angle is flat.
 *
 * @param eps The largest angle between them, in radians. Each quaternion's
 * length must stay within `2 ** -22` (single-precision rounding) of 1.
 */
export function isSameRotation(
  q: {
    readonly x: number;
    readonly y: number;
    readonly z: number;
    readonly w: number;
  },
  e: {
    readonly x: number;
    readonly y: number;
    readonly z: number;
    readonly w: number;
  },
  eps: number,
): boolean {
  if (!Number.isFinite(eps) || eps < 0) return false;
  if (
    ![q, e].every(
      ({ x, y, z, w }: typeof q): boolean =>
        Math.abs(Math.hypot(x, y, z, w) - 1) <= UNIT_NORM_SLACK,
    )
  )
    return false;
  const x: number = e.w * q.x - e.x * q.w - e.y * q.z + e.z * q.y;
  const y: number = e.w * q.y + e.x * q.z - e.y * q.w - e.z * q.x;
  const z: number = e.w * q.z - e.x * q.y + e.y * q.x - e.z * q.w;
  const w: number = e.w * q.w + e.x * q.x + e.y * q.y + e.z * q.z;
  return 2 * Math.atan2(Math.hypot(x, y, z), Math.abs(w)) <= eps;
}

const UNIT_NORM_SLACK: number = 2 ** -22;
