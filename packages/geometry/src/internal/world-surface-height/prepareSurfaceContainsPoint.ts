import type {
  IAutoMovieGroundQueryPoint,
  IAutoMovieVector3,
} from "@automovie/interface";

import { hypotBinary64 } from "../binary64/binary64Operations/hypotBinary64";
import { placeWeldDistance } from "../mesh-topology/placeWeldDistance";
import { edgeCrossesRay } from "../planar-intersection/edgeCrossesRay";
import { prepareClosestPointOnSegmentXZ } from "../segment-geometry/segmentDistanceOperations/prepareClosestPointOnSegmentXZ";
import type { ISurfaceFootprintEdge } from "./ISurfaceFootprintEdge";

/**
 * Prepare whether an XZ point lies on a world surface's footprint, its edge
 * included.
 *
 * The footprint is an implicitly closed ring in plan. A point as close
 * to an edge as a mesh of the ring welds is on the surface, because the edge of a floor is still floor;
 * otherwise the even-odd ray-crossing rule decides. The answer is exact for a
 * simple ring and arbitrary for a self-crossing one, and an empty ring contains
 * nothing. Height is not consulted.
 * Parameter polygon: World surface footprint in XZ.
 * Parameter includeBoundary: False for a hole, whose rim still bears weight.
 * Returns: A reader of whether a plan position in world metres is inside or on
 * the footprint.
 */
export function prepareSurfaceContainsPoint(
  polygon: readonly IAutoMovieGroundQueryPoint[],
  includeBoundary: boolean = true,
): (point: IAutoMovieGroundQueryPoint) => boolean {
  const edges: readonly ISurfaceFootprintEdge[] = polygon.map(
    (
      current: IAutoMovieGroundQueryPoint,
      index: number,
    ): ISurfaceFootprintEdge => {
      const prior: IAutoMovieGroundQueryPoint =
        polygon[index === 0 ? polygon.length - 1 : index - 1]!;
      return {
        closest: prepareClosestPointOnSegmentXZ(prior, current),
        current,
        prior,
        minX: Math.min(prior.x, current.x),
        maxX: Math.max(prior.x, current.x),
        minZ: Math.min(prior.z, current.z),
        maxZ: Math.max(prior.z, current.z),
      };
    },
  );
  const rim: number = placeWeldDistance(polygon);
  return (point: IAutoMovieGroundQueryPoint): boolean => {
    const { x, z } = point;
    const near: number = Math.max(rim, placeWeldDistance([point]));
    for (const { closest, minX, maxX, minZ, maxZ } of edges) {
      // Farther than the rim from its bounds is farther from the edge.
      if (
        x < minX - near ||
        x > maxX + near ||
        z < minZ - near ||
        z > maxZ + near
      )
        continue;
      const nearest: IAutoMovieVector3 = closest(point);
      if (hypotBinary64(x - nearest.x, z - nearest.z) <= near)
        return includeBoundary;
    }
    let inside: boolean = false;
    for (const { current, prior } of edges)
      if (
        edgeCrossesRay(prior.x, prior.z, current.x, current.z, x, z)
      )
        inside = !inside;
    return inside;
  };
}
