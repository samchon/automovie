import type {
  IAutoMoviePolygonBounds,
  IAutoMovieVector2,
} from "@automovie/interface";

export function polygonBounds(
  polygon: readonly IAutoMovieVector2[],
): IAutoMoviePolygonBounds.IResult {
  const min: IAutoMovieVector2 = { x: Infinity, y: Infinity };
  const max: IAutoMovieVector2 = { x: -Infinity, y: -Infinity };
  for (const { x, y } of polygon) {
    if (x < min.x) min.x = x;
    if (y < min.y) min.y = y;
    if (x > max.x) max.x = x;
    if (y > max.y) max.y = y;
  }
  return { min, max };
}
