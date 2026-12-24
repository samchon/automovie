import type {
  IAutoMoviePolygonBounds,
  IAutoMovieVector2,
} from "@automovie/interface";

export function polygonBounds(
  polygon: readonly IAutoMovieVector2[],
): IAutoMoviePolygonBounds.IResult {
  const min: IAutoMovieVector2 = { x: Infinity, y: Infinity };
  const max: IAutoMovieVector2 = { x: -Infinity, y: -Infinity };
  for (const point of polygon) {
    if (point.x < min.x) min.x = point.x;
    if (point.y < min.y) min.y = point.y;
    if (point.x > max.x) max.x = point.x;
    if (point.y > max.y) max.y = point.y;
  }
  return { min, max };
}
