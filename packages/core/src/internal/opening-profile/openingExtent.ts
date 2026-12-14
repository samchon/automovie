import type {
  IAutoMovieOpeningExtent,
  IAutoMovieOpeningProfile,
  IAutoMoviePolygonBounds,
} from "@automovie/interface";

import { roundDrawingScalar } from "../drawing-rounding/roundDrawingScalar";
import { outlineHull } from "../planar-outline/outlineHull";
import { polygonBounds } from "../planar-outline/polygonBounds";

export function openingExtent(
  profile: IAutoMovieOpeningProfile,
): IAutoMovieOpeningExtent.IResult {
  const bounds: IAutoMoviePolygonBounds.IResult = polygonBounds(
    outlineHull(profile),
  );
  return {
    width: roundDrawingScalar(bounds.max.x - bounds.min.x),
    height: roundDrawingScalar(bounds.max.y - bounds.min.y),
  };
}
