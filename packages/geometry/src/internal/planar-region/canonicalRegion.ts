import type {
  IAutoMovieGeometryError,
  IAutoMovieRegionRing,
  IAutoMovieRegionTriangulation,
  IAutoMovieResult,
  IAutoMovieVector2,
} from "@automovie/interface";

import { measurePlanarArea } from "../planar-area/measurePlanarArea";
import type { IRegionCorner } from "./IRegionCorner";
import { admitRegionRings } from "./admitRegionRings";

/**
 * Validate one planar region and lay its rings out canonically, without cutting
 * triangles.
 *
 * Every point is copied; the outer ring is wound counter-clockwise and each
 * hole clockwise by reversing a ring when its signed area disagrees, and the
 * rings are concatenated outer first, then holes in declared order.
 * `sourceIndices` records each canonical point's index in the flattened input.
 * Where a hole touches another ring, both have the corner, and both name the one
 * of the input that comes first at that place. The input rings are only read.
 *
 * `label` names the region in the returned diagnostic, so `triangulateRegion`
 * says `polygon` while a loft names the failing section, and the author learns
 * which of several sections holds the bad ring. Triangles are left to
 * `trianglesOf` because a loft validates and lays out every section but
 * triangulates only its two end caps.
 * Parameter outer: Outer boundary in XY metres.
 * Parameter holes: Voids inside the outer boundary.
 * Parameter label: Name of the region in diagnostics.
 * Returns: The canonical layout and its enclosed area.
 */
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

export function canonicalRegion(
  outer: readonly IAutoMovieVector2[],
  holes: ReadonlyArray<readonly IAutoMovieVector2[]>,
  label: string,
): IAutoMovieResult<Omit<IAutoMovieRegionTriangulation, "triangles">, IAutoMovieGeometryError, null> {
  const admitted = admitRegionRings({ outer, holes }, label);
  if (!admitted.success) return admitted;
  return { success: true, value: layoutAdmittedRegion(admitted.value) };
}
