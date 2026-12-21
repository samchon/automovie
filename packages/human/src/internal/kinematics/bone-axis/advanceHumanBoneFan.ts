import type { AutoMovieVector3Tuple } from "@automovie/interface";

/**
 * Advance a datum by a signed distance along equally weighted bone directions.
 *
 * Derived from the normalized sum of the segment unit vectors. Normalizing
 * each bone first keeps a longer digit from steering the entire ray.
 * The origin and all lengths use the same Cartesian millimetre frame.
 */
export function advanceHumanBoneFan(
  origin: AutoMovieVector3Tuple,
  segments: readonly (readonly [AutoMovieVector3Tuple, AutoMovieVector3Tuple])[],
  length: number,
): AutoMovieVector3Tuple {
  const sum: AutoMovieVector3Tuple = [0, 0, 0];
  for (const [a, b] of segments) {
    const x: number = b[0] - a[0];
    const y: number = b[1] - a[1];
    const z: number = b[2] - a[2];
    const d: number = Math.hypot(x, y, z);
    // Detects degenerate or overflowing segment vector norm.
    if (d <= 0 || d === Infinity)
      throw new RangeError("A bone direction needs distinct finite endpoints.");
    sum[0] += x / d;
    sum[1] += y / d;
    sum[2] += z / d;
  }
  const norm: number = Math.hypot(sum[0], sum[1], sum[2]);
  if (norm <= 0)
    throw new RangeError("The bone fan has no resultant direction.");
  const point: AutoMovieVector3Tuple = [
    origin[0] + (sum[0] * length) / norm,
    origin[1] + (sum[1] * length) / norm,
    origin[2] + (sum[2] * length) / norm,
  ];
  // Detects arithmetic overflow in extended bone datum.
  if (
    Math.abs(point[0]) === Infinity ||
    Math.abs(point[1]) === Infinity ||
    Math.abs(point[2]) === Infinity
  )
    throw new RangeError("The extended bone datum must be finite.");
  return point;
}
