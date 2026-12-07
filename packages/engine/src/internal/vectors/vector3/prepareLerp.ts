import type { IAutoMovieVector3 } from "@automovie/interface";

/**
 * Snapshot a segment and return its linear interpolator.
 *
 * Later edits of `from` and `to` do not reach the interpolator. A ratio outside
 * [0, 1] extrapolates, and each call returns a fresh vector.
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
