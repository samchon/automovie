import type { IAutoMovieVector3 } from "@automovie/interface";

/** Read a group centroid in member order, stopping at the first absent point. */
export function readPerformShotCentroid(
  count: number,
  pointAt: (index: number) => IAutoMovieVector3 | null | undefined,
): IAutoMovieVector3 | null {
  if (count === 0) return null;
  const mean: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
  for (let index: number = 0; index < count; ++index) {
    const point: IAutoMovieVector3 | null | undefined = pointAt(index);
    if (point === undefined || point === null) return null;
    const size: number = index + 1;
    const priorWeight: number = index / size;
    mean.x = mean.x * priorWeight + point.x / size;
    mean.y = mean.y * priorWeight + point.y / size;
    mean.z = mean.z * priorWeight + point.z / size;
  }
  return mean;
}
