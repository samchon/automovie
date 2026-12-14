/**
 * The distance between two particles of a buffer.
 */
export function softCordParticleDistance(
  x: Float64Array<ArrayBufferLike>,
  i: number,
  k: number,
): number {
  return Math.hypot(
    x[i * 3] - x[k * 3],
    x[i * 3 + 1] - x[k * 3 + 1],
    x[i * 3 + 2] - x[k * 3 + 2],
  );
}
