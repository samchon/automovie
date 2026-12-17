/** Compare unit quaternion rotations up to sign with their absolute dot product. */
export function qclose(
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
  eps: number = 1e-6,
): boolean {
  const dot: number = q.x * e.x + q.y * e.y + q.z * e.z + q.w * e.w;
  return Math.abs(Math.abs(dot) - 1) <= eps;
}
