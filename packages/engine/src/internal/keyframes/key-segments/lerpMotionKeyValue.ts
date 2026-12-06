/** Interpolate two values, exact at both ends when their signs differ. */
export function lerpMotionKeyValue(a: number, b: number, u: number): number {
  return Math.sign(a) === Math.sign(b) ? a + (b - a) * u : a * (1 - u) + b * u;
}
