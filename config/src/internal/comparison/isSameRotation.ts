/** Whether two unit quaternions turn alike, whatever their sign. */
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
  const dot: number = q.x * e.x + q.y * e.y + q.z * e.z + q.w * e.w;
  return Math.abs(Math.abs(dot) - 1) <= eps;
}
