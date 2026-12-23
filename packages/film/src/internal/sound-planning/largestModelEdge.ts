import { AutoMovieGeometryProductionModelOperations } from "@automovie/geometry";
import type { IAutoMovieModel, IAutoMovieVector3 } from "@automovie/interface";

/**
 * The largest edge in metres of the box around a model in its rest pose, or null
 * for a model without a vertex.
 */
export function largestModelEdge(model: IAutoMovieModel): number | null {
  const points: readonly IAutoMovieVector3[] =
    AutoMovieGeometryProductionModelOperations.modelPartPoints(model).all;
  let largest: number | null = null;
  for (const axis of ["x", "y", "z"] as const) {
    let least: number = Infinity;
    let greatest: number = -Infinity;
    for (const point of points) {
      least = Math.min(least, point[axis]);
      greatest = Math.max(greatest, point[axis]);
    }
    if (greatest >= least) largest = Math.max(largest ?? 0, greatest - least);
  }
  return largest;
}
