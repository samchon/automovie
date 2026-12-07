import type { IAutoMovieVector3 } from "@automovie/interface";

/**
 * The eight corners of an axis-aligned box from its full sides, without a
 * production hull helper.
 *
 * @param size The box's full sides, metres.
 * @param center The box's centre, metres; the origin when absent.
 * @returns The corners, `x` slowest and `z` fastest.
 */
export function archetypeBoxCorners(
  size: IAutoMovieVector3,
  center: IAutoMovieVector3 = { x: 0, y: 0, z: 0 },
): IAutoMovieVector3[] {
  const points: IAutoMovieVector3[] = [];
  for (const x of [-1, 1])
    for (const y of [-1, 1])
      for (const z of [-1, 1])
        points.push({
          x: center.x + (x * size.x) / 2,
          y: center.y + (y * size.y) / 2,
          z: center.z + (z * size.z) / 2,
        });
  return points;
}
