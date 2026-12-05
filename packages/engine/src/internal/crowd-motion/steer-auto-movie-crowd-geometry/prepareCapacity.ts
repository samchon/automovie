/**
 * A reader of the largest share `a` in [0, 1] of a velocity change `u` an agent can take
 * within its speed cap, `|v + a u| <= top`: the larger root of the quadratic
 * when the cap holds at `a = 0`, and nothing when it does not.
 * Parameter top: The speed cap, metres per second.
 * Returns: A reader of the share by the velocity, metres per second, and the
 * change.
 */
export function prepareCapacity(
  top: number,
): (vx: number, vz: number, ux: number, uz: number) => number {
  const square: number = top * top;
  return (vx: number, vz: number, ux: number, uz: number): number => {
    const a: number = ux * ux + uz * uz;
    if (a < 1e-24) return 1;
    const b: number = vx * ux + vz * uz;
    const c: number = vx * vx + vz * vz - square;
    if (c > 0) return 0;
    const root: number = (-b + Math.sqrt(Math.max(0, b * b - a * c))) / a;
    return Math.min(1, Math.max(0, root));
  };
}
