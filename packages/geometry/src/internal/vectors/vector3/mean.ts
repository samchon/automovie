import type { IAutoMovieVector3 } from "@automovie/interface";

/** Average at least one point with equal weights. */
export function mean(
  points: readonly IAutoMovieVector3[],
): IAutoMovieVector3 {
  let x: number = 0;
  let y: number = 0;
  let z: number = 0;
  for (const point of points) {
    x += point.x;
    y += point.y;
    z += point.z;
  }
  const share: number = 1 / points.length;
  return { x: x * share, y: y * share, z: z * share };
}
