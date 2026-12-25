import type {
  IAutoMoviePlanarRegion,
  IAutoMovieVector2,
} from "@automovie/interface";

import { placeInRing } from "../planar-outline/placeInRing";

/** Whether a point lies in a region, whose rings belong to it. */
export function inPlanarRegion(
  point: IAutoMovieVector2,
  { outer, holes }: IAutoMoviePlanarRegion,
): boolean {
  return (
    placeInRing(point, outer) >= 0 &&
    !(holes ?? []).some((hole: readonly IAutoMovieVector2[]): boolean =>
      placeInRing(point, hole) > 0,
    )
  );
}
