import type { IAutoMoviePlanarPoint } from "@automovie/interface";

/*
 * The closing edges of a polygon; a two-point polygon has its one segment.
 */
export function planEdges(
  polygon: readonly IAutoMoviePlanarPoint[],
): Array<[IAutoMoviePlanarPoint, IAutoMoviePlanarPoint]> {
  if (polygon.length < 2) return [];
  if (polygon.length === 2) return [[polygon[0]!, polygon[1]!]];
  return polygon.map(
    (
      point: IAutoMoviePlanarPoint,
      index: number,
    ): [IAutoMoviePlanarPoint, IAutoMoviePlanarPoint] => [
      point,
      polygon[(index + 1) % polygon.length]!,
    ],
  );
}
