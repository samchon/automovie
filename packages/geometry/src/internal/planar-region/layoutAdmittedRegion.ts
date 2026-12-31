import type {
  IAutoMovieRegionRing,
  IAutoMovieRegionTriangulation,
  IAutoMovieVector2,
} from "@automovie/interface";

import { measurePlanarArea } from "../planar-area/measurePlanarArea";
import type { IRegionCorner } from "./IRegionCorner";

/** Lay out already-admitted region rings canonically without re-running ring admission. */
export function layoutAdmittedRegion(
  admittedRings: IRegionCorner[][],
): Omit<IAutoMovieRegionTriangulation, "triangles"> {
  const points: IAutoMovieVector2[] = [];
  const sourceIndices: number[] = [];
  const rings: IAutoMovieRegionRing[] = [];
  let area: number = 0;
  admittedRings.forEach(
    (ring: IRegionCorner[], index: number): void => {
      // Reversal maps corner k to corner size - 1 - k. A loft refuses sections
      // whose rings disagree in winding, so every section is reversed or none
      // is, and corner k of one section still answers to corner k of the next.
      if (measurePlanarArea(ring) > 0 !== (index === 0)) ring.reverse();
      rings.push({ start: points.length, count: ring.length });
      for (const { x, y, source } of ring) {
        points.push({ x, y });
        sourceIndices.push(source);
      }
      area += measurePlanarArea(ring);
    },
  );
  return { points, sourceIndices, rings, area };
}
