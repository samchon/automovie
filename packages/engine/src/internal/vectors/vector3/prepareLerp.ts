import type { IAutoMovieVector3 } from "@automovie/interface";

/**
 * Snapshot a vector segment and return a function that evaluates its affine
 * line.
 *
 * Use one Cartesian frame and unit for both endpoints. The evaluator retains
 * the initial origin and coordinate differences. Later edits to the endpoint
 * records are invisible. Each call adds the origin to the endpoint difference
 * multiplied by the ratio, returns a fresh vector and allows extrapolation.
 * Ordinary binary64 operations apply, including overflow in the difference.
 */
export function prepareLerp(
  from: IAutoMovieVector3,
  to: IAutoMovieVector3,
): (ratio: number) => IAutoMovieVector3 {
  const x: number = from.x;
  const dx: number = to.x - from.x;
  const y: number = from.y;
  const dy: number = to.y - from.y;
  const z: number = from.z;
  const dz: number = to.z - from.z;
  return (ratio: number): IAutoMovieVector3 => ({
    x: x + dx * ratio,
    y: y + dy * ratio,
    z: z + dz * ratio,
  });
}
