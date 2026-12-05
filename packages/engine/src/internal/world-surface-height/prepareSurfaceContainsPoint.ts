import type {
  IAutoMovieGroundQueryPoint,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieEngineMath } from "../../math/AutoMovieEngineMath";

/**
 * Prepare whether an XZ point lies on a world surface's footprint, its edge
 * included.
 *
 * The footprint is an implicitly closed ring in plan. A point within 1e-9 m of
 * any edge is on the surface, because the edge of a floor is still floor;
 * otherwise the even-odd ray-crossing rule decides. The answer is exact for a
 * simple ring and arbitrary for a self-crossing one, and an empty ring contains
 * nothing. Height is not consulted.
 * Parameter polygon: World surface footprint in XZ.
 * Returns: A reader of whether a plan position in world metres is inside or on
 * the footprint.
 */
export function prepareSurfaceContainsPoint(
  polygon: readonly IAutoMovieGroundQueryPoint[],
): (point: IAutoMovieGroundQueryPoint) => boolean {
  const edges: readonly IEdge[] = polygon.map(
    (current: IAutoMovieGroundQueryPoint, index: number): IEdge => {
      const prior: IAutoMovieGroundQueryPoint =
        polygon[index === 0 ? polygon.length - 1 : index - 1]!;
      return {
        closest: AutoMovieEngineMath.prepareClosestPointOnSegmentXZ(
          current,
          polygon[(index + 1) % polygon.length]!,
        ),
        current,
        prior,
        deltaX: prior.x - current.x,
        deltaZ: prior.z - current.z,
      };
    },
  );
  return (point: IAutoMovieGroundQueryPoint): boolean => {
    for (const { closest } of edges) {
      const nearest: IAutoMovieVector3 = closest(point);
      if (Math.hypot(point.x - nearest.x, point.z - nearest.z) <= EDGE_TOLERANCE)
        return true;
    }
    let inside: boolean = false;
    for (const { current, prior, deltaX, deltaZ } of edges)
      if (
        current.z > point.z !== prior.z > point.z &&
        point.x < (deltaX * (point.z - current.z)) / deltaZ + current.x
      )
        inside = !inside;
    return inside;
  };
}

/**
 * One edge of the ring: its nearest point to a position, and the corner before
 * it with the span from its own corner.
 */
interface IEdge {
  closest: (point: IAutoMovieGroundQueryPoint) => IAutoMovieVector3;
  current: IAutoMovieGroundQueryPoint;
  prior: IAutoMovieGroundQueryPoint;
  deltaX: number;
  deltaZ: number;
}

/**
 * Plan distance, in metres, within which a point lies on a footprint edge.
 */
const EDGE_TOLERANCE: number = 1e-9;
