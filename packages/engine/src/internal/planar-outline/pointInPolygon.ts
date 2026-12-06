import type { IAutoMoviePlanarPoint } from "@automovie/interface";

import { AutoMovieEngineGeometry } from "../../geometry/AutoMovieEngineGeometry";
import { pointOnSegment } from "./pointOnSegment";

export function pointInPolygon(
  point: IAutoMoviePlanarPoint,
  polygon: readonly IAutoMoviePlanarPoint[],
): boolean {
  for (let index: number = 0; index < polygon.length; ++index)
    if (
      pointOnSegment(
        point,
        polygon[index]!,
        polygon[(index + 1) % polygon.length]!,
      )
    )
      return true;
  return AutoMovieEngineGeometry.pointInPlanarRing(point, polygon);
}
