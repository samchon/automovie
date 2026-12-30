/**
 * Use exact shares on edges and where the squared residual loses precision.
 * The radius only admits or rejects a face and cannot change its weights.
 */
export function needsExactSurfaceWeights(
  squared: number, error: number, a: number, b: number, c: number,
): boolean {
  return squared > error && squared < Infinity
    ? Number(a === 0) + Number(b === 0) + Number(c === 0) === 1
    : true;
}
