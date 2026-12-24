import type {
  IAutoMoviePlanarRegion,
  IAutoMovieVector2,
} from "@automovie/interface";

import { pointInPlanarRing } from "../planar-intersection/pointInPlanarRing";

/** Whether a point lies within a region's outer ring and in none of its holes. */
export function inPlanarRegion(
  point: IAutoMovieVector2,
  { outer, holes }: IAutoMoviePlanarRegion,
): boolean {
  return (
    pointInPlanarRing(point, outer) &&
    !(holes ?? []).some((hole: readonly IAutoMovieVector2[]): boolean =>
      pointInPlanarRing(point, hole),
    )
  );
}
