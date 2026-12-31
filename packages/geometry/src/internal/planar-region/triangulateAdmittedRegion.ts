import type { IAutoMovieRegionTriangulation } from "@automovie/interface";

import type { IRegionCorner } from "./IRegionCorner";
import { layoutAdmittedRegion } from "./layoutAdmittedRegion";
import { trianglesOf } from "./trianglesOf";

/** Cut already-admitted region rings into triangles without re-running ring admission. */
export function triangulateAdmittedRegion(
  admittedRings: IRegionCorner[][],
): IAutoMovieRegionTriangulation {
  const region: Omit<IAutoMovieRegionTriangulation, "triangles"> =
    layoutAdmittedRegion(admittedRings);
  return { ...region, triangles: trianglesOf(region.points, region.rings) };
}
