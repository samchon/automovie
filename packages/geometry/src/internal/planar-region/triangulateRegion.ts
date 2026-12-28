import type {
  IAutoMovieGeometryError,
  IAutoMovieRegionTriangulation,
  IAutoMovieResult,
  IAutoMovieVector2,
} from "@automovie/interface";

import type { IRegionCorner } from "./IRegionCorner";
import { canonicalRegion, layoutAdmittedRegion } from "./canonicalRegion";
import { trianglesOf } from "./trianglesOf";

/** Cut already-admitted region rings into triangles without re-running ring admission. */
export function triangulateAdmittedRegion(
  admittedRings: IRegionCorner[][],
): IAutoMovieRegionTriangulation {
  const region = layoutAdmittedRegion(admittedRings);
  return { ...region, triangles: trianglesOf(region.points, region.rings) };
}

/**
 * Validate one planar region, wind it canonically and cut it into triangles, naming
 * the region `label` in any diagnostic.
 *
 * The public triangulator defaults its label to `polygon`, and region extrusion
 * with its own label, so the author learns which region holds a bad ring.
 * Parameter outer: Outer boundary in `x, y` metres, any winding.
 * Parameter holes: Voids inside the outer boundary.
 * Parameter label: Name of the region in diagnostics.
 * Returns: The canonical layout with its counter-clockwise triangles.
 * Returns the first invalid-ring finding.
 */
export function triangulateRegion(
  outer: readonly IAutoMovieVector2[],
  holes: ReadonlyArray<readonly IAutoMovieVector2[]>,
  label: string,
): IAutoMovieResult<IAutoMovieRegionTriangulation, IAutoMovieGeometryError, null> {
  const admitted = canonicalRegion(outer, holes, label);
  if (!admitted.success) return admitted;
  const region = admitted.value;
  return {
    success: true,
    value: { ...region, triangles: trianglesOf(region.points, region.rings) },
  };
}
