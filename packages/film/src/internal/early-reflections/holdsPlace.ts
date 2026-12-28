import { AutoMovieGeometryPlanarGeometry } from "@automovie/geometry";
import type { IAutoMovieVector2 } from "@automovie/interface";

/** Whether a place lies in an outline, whose edge belongs to it. */
export function holdsPlace(
  outline: readonly IAutoMovieVector2[],
  place: IAutoMovieVector2,
): boolean {
  return AutoMovieGeometryPlanarGeometry.placeInRing(place, outline) >= 0;
}
