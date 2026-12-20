import type {
  IAutoMoviePlanarPoint,
  IAutoMoviePolygonBounds,
} from "@automovie/interface";

export function polygonBounds(
  polygon: readonly IAutoMoviePlanarPoint[],
): IAutoMoviePolygonBounds.IResult {
  const min: IAutoMoviePlanarPoint = { x: Infinity, y: Infinity };
  const max: IAutoMoviePlanarPoint = { x: -Infinity, y: -Infinity };
  for (const point of polygon) {
    if (point.x < min.x) min.x = point.x;
    if (point.y < min.y) min.y = point.y;
    if (point.x > max.x) max.x = point.x;
    if (point.y > max.y) max.y = point.y;
  }
  return { min, max };
}
