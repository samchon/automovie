import { measureTuplePlanarArea } from "../planar-area/measureTuplePlanarArea";
import { intersectConvexPolygons } from "../planar-intersection/intersectConvexPolygons";
import { PLANAR_EPSILON } from "../planar-region/PLANAR_EPSILON";

/** Whether two triangulated rings share area. */
export function polygonTrianglesOverlapInterior(
  subject: readonly (readonly [number, number][])[],
  boundary: readonly (readonly [number, number][])[],
): boolean {
  for (const inside of subject)
    for (const outside of boundary) {
      const overlap: [number, number][] = intersectConvexPolygons(
        inside,
        outside,
      );
      if (Math.abs(measureTuplePlanarArea(overlap)) > PLANAR_EPSILON)
        return true;
    }
  return false;
}
