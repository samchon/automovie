/**
 * Use exact shares on edges and where the squared residual loses precision.
 * The radius only admits or rejects a face and cannot change its weights.
 *
 * Rounded shares stand only where all three are positive or one corner carries the whole.
 */
export function needsExactSurfaceWeights(
  squared: number, error: number, a: number, b: number, c: number,
): boolean {
  if (squared > error && squared < Infinity) {
    const positive: number = Number(a > 0) + Number(b > 0) + Number(c > 0);
    if (positive === 3 || (positive === 1 && a + b + c === 1)) return false;
  }
  return true;
}
