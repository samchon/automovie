import type { IAutoMovieGeometryError, IAutoMovieResult } from "@automovie/interface";

import { refuseGeometry } from "../geometry-result/refuseGeometry";
import { measureTuplePlanarArea } from "../planar-area/measureTuplePlanarArea";
import { intersectConvexPolygons } from "../planar-intersection/intersectConvexPolygons";
import { PLANAR_EPSILON } from "../planar-region/PLANAR_EPSILON";

/** Whether two triangulated rings share area. */
export function polygonTrianglesOverlapInterior(
  subject: readonly (readonly [number, number][])[],
  boundary: readonly (readonly [number, number][])[],
): IAutoMovieResult<boolean, IAutoMovieGeometryError, null> {
  for (const inside of subject)
    for (const outside of boundary) {
      const overlap: ReturnType<typeof intersectConvexPolygons> = intersectConvexPolygons(
        inside,
        outside,
      );
      if (!overlap.success) return overlap;
      const area: number = Math.abs(measureTuplePlanarArea(overlap.value));
      if (!Number.isFinite(area))
        return refuseGeometry("measurement", "The overlap area exceeds binary64.");
      if (area > PLANAR_EPSILON) return { success: true, value: true };
    }
  return { success: true, value: false };
}
