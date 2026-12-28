import { buildRayHierarchy } from "../spatial-search/buildRayHierarchy";
import { prepareNearestSurfaceSearch } from "../surface-tree/prepareNearestSurfaceSearch";

/**
 * Prepare the search for the point of a surface nearest to any point.
 *
 * Any set of triangles serves, for no sign is read: it may be open, in pieces
 * or part of a larger mesh. With `facing`, a triangle without area shows no side
 * and is passed over. The positions are copied, so a surface that has moved is
 * prepared again. One that moves often keeps its own tree, whose search is
 * `prepareNearestSurfaceSearch`. `createSignedMeshQuery` also tells the side of the point.
 *
 * @param positions Flat XYZ triples.
 * @param indices Three vertex indices per triangle.
 * @returns The nearest point, or null where no triangle meets the limits.
 */
export function prepareNearestSurfacePoint(
  positions: ArrayLike<number>,
  indices: ArrayLike<number>,
): ReturnType<typeof prepareNearestSurfaceSearch> {
  return prepareNearestSurfaceSearch(buildRayHierarchy(positions, indices));
}
