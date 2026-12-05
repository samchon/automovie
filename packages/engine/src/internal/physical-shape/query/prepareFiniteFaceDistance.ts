import type { IAutoMovieVector3 } from "@automovie/interface";

import { readExteriorShapeDistance } from "./readExteriorShapeDistance";

export function prepareFiniteFaceDistance(
  halfWidth: number,
  halfDepth: number,
): (point: IAutoMovieVector3) => number {
  return (point) => readExteriorShapeDistance(
    Math.abs(point.x) - halfWidth,
    Math.abs(point.y),
    Math.abs(point.z) - halfDepth,
  );
}
