import type { IAutoMoviePolygonBounds } from "@automovie/interface";

import { nestedCoordinateRounding } from "../scalar-arithmetic/nestedCoordinateRounding";

export function ringPairRounding(
  a: IAutoMoviePolygonBounds.IResult, b: IAutoMoviePolygonBounds.IResult,
): number {
  return nestedCoordinateRounding(Math.max(
    Math.abs(a.min.x), Math.abs(a.min.y), Math.abs(a.max.x), Math.abs(a.max.y),
    Math.abs(b.min.x), Math.abs(b.min.y), Math.abs(b.max.x), Math.abs(b.max.y),
  ));
}
