import type { IAutoMovieBuiltSpace, IAutoMovieVector3 } from "@automovie/interface";

import { prepareBuiltSpaceContainment } from "./prepareBuiltSpaceContainment";

/**
 * Does one logical space's own stated volume contain a point?
 *
 * A celled space is the union of its half-space cells, a shelled space uses
 * its closed boundary, and a space with neither spelling contains nothing.
 * Descendant containment, room visibility, prop occupancy and basin
 * containment share this per-space reader.
 *
 * Boundary points are intended inside. Cell slack is 1e-9 in the plane's
 * scale, measured in metres only for unit normals. A shell is read by
 * `createMeshWindingQuery`: a point on a shell triangle within its
 * area-scaled slack is inside, and otherwise the winding number distinguishes
 * the outer region from inward-wound voids. Raw binary64 products and sums
 * can overflow or lose accuracy for extreme or nearly degenerate inputs; the
 * returned Boolean is not an exact containment certificate.
 *
 * @param space Logical space whose stated volume is tested.
 * @param point World point, in metres.
 * @returns True when the point lies inside or on the stated volume.
 */
export function builtSpaceContainsPoint(
  space: IAutoMovieBuiltSpace,
  point: IAutoMovieVector3,
): boolean {
  return prepareBuiltSpaceContainment(space)(point);
}
