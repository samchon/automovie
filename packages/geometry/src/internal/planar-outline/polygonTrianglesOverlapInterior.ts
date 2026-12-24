import type {
  IAutoMovieGeometryError,
  IAutoMovieResult,
} from "@automovie/interface";

import { refuseGeometry } from "../geometry-result/refuseGeometry";
import { flatDoubledArea } from "../planar-area/flatDoubledArea";
import { sumDoubledArea } from "../planar-area/sumDoubledArea";
import { intersectConvexPolygons } from "../planar-intersection/intersectConvexPolygons";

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
      const area: number = Math.abs(sumDoubledArea(overlap.value, 0, 1));
      // Own overlap area can overflow binary64 on large polygons.
      if (area === Infinity)
        return refuseGeometry("measurement", "The overlap area exceeds binary64.");
      if (area > flatDoubledArea(overlap.value, 0, 1))
        return { success: true, value: true };
    }
  return { success: true, value: false };
}
