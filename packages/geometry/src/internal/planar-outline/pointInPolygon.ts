import type { IAutoMovieVector2 } from "@automovie/interface";

import { pointInPlanarRing } from "../planar-intersection/pointInPlanarRing";
import { pointOnSegment } from "./pointOnSegment";

export function pointInPolygon(
  point: IAutoMovieVector2,
  polygon: readonly IAutoMovieVector2[],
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
  return pointInPlanarRing(point, polygon);
}
