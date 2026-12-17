/**
 * Cartesian inner product of the iteration's equal-length work vectors.
 *
 * @param a The first vector.
 * @param b The second vector, as long as `a`.
 */
export function humanInteractionMeshStepDot(
  a: Float64Array,
  b: Float64Array,
): number {
  let out: number = 0;
  for (let i: number = 0; i < a.length; i++) out += a[i]! * b[i]!;
  return out;
}
