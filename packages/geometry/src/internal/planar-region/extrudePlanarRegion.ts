import type {
  IAutoMovieGeometryError,
  IAutoMovieMesh,
  IAutoMoviePlanarRegionExtrusion,
  IAutoMovieResult,
} from "@automovie/interface";

import { emitPlanarRegionPrism } from "./emitPlanarRegionPrism";
import { planarExtrusionDepthFailure } from "./planarExtrusionDepthFailure";
import { triangulateRegion } from "./triangulateRegion";

/**
 * Extrude a planar region of any outline, with any holes, along local Z into a
 * closed triangle mesh from `-depth / 2` to `+depth / 2`.
 *
 * The outline may be concave and either ring may wind either way. Coordinates
 * are metres and the region is only read. Each cap and each side has its own
 * corners, so the edges are sharp, and the texture coordinates are metres: a
 * cap's are its own XY, a side's run along its ring and across the depth.
 *
 * A wall with doors and windows of any outline is this operation on each part
 * that `AutoMovieGeometryPlanarAreaOperations.subtractPlanarRegions`
 * leaves of the wall.
 *
 * Triangulate the contours and emit a closed prism at the admitted depth.
 *
 * @returns The closed mesh, or a finding that names the ring which crosses
 *   itself, has no area or leaves the outline, or a depth that is not positive.
 */
export function extrudePlanarRegion(
  input: IAutoMoviePlanarRegionExtrusion,
): IAutoMovieResult<IAutoMovieMesh, IAutoMovieGeometryError, null> {
  const failure = planarExtrusionDepthFailure(input.depth);
  if (failure !== null) return failure;
  const triangulated = triangulateRegion(
    input.outer,
    input.holes ?? [],
    "polygon",
  );
  if (!triangulated.success) return triangulated;
  return {
    success: true,
    value: emitPlanarRegionPrism(triangulated.value, input.depth),
  };
}
