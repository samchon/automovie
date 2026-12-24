import type {
  IAutoMovieGeometryError,
  IAutoMovieRegionTriangulation,
  IAutoMovieResult,
  IAutoMovieVector2,
} from "@automovie/interface";

import { refuseGeometry } from "../geometry-result/refuseGeometry";
import { canonicalRegion } from "./canonicalRegion";
import { trianglesOf } from "./trianglesOf";

/**
 * Validate one planar region, wind it canonically, and ear-clip it, naming the
 * region `label` in any diagnostic.
 *
 * The public triangulator defaults its label to `polygon`, and region extrusion
 * with its own label, so the author learns which region holds a bad ring.
 * Parameter outer: Outer boundary in `x, y` metres, any winding.
 * Parameter holes: Voids inside the outer boundary.
 * Parameter label: Name of the region in diagnostics.
 * Returns: The canonical layout with its counter-clockwise triangles.
 * Returns the first invalid-ring finding. A region whose rings cross by less than the
 * admission sees has no triangles either, and the finding holds its rings.
 */
export function triangulateRegion(
  outer: readonly IAutoMovieVector2[],
  holes: ReadonlyArray<readonly IAutoMovieVector2[]>,
  label: string,
): IAutoMovieResult<IAutoMovieRegionTriangulation, IAutoMovieGeometryError, null> {
  const admitted = canonicalRegion(outer, holes, label);
  if (!admitted.success) return admitted;
  const region = admitted.value;
  const triangles: number[] | null = trianglesOf(region.points, region.rings);
  if (triangles === null)
    return refuseGeometry("mesh", `The rings of the ${label} cross, so no triangles fill it.`, {
      path: "$input",
      value: region.rings.map(({ start, count }) =>
        region.points.slice(start, start + count).map(({ x, y }) => [x, y]),
      ),
      expected: "Rings that neither cross themselves nor each other",
      fix: "Move the corners so that no two sides cross.",
    });
  return { success: true, value: { ...region, triangles } };
}
