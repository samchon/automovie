import { AutoMovieEngineMath } from "@automovie/engine";
import type {
  IAutoMovieFootprintRing,
  IAutoMovieVector3,
} from "@automovie/interface";

/**
 * Radius of the largest clearance disk before meeting this closed ring's rim.
 *
 * @param ring The closed footprint ring.
 * @returns The plan distance from a point to the ring's nearest edge, metres.
 */
export function prepareTerrainRimDistance(
  ring: IAutoMovieFootprintRing,
): (point: IAutoMovieVector3) => number {
  const edges: ((point: IAutoMovieVector3) => IAutoMovieVector3)[] = [];
  let start: IAutoMovieVector3 | undefined = ring.points.at(-1);
  for (const end of ring.points) {
    if (start !== undefined)
      edges.push(AutoMovieEngineMath.prepareClosestPointOnSegmentXZ(start, end));
    start = end;
  }
  return (point: IAutoMovieVector3): number => {
    let distance: number = Infinity;
    for (const closestTo of edges) {
      const closest: IAutoMovieVector3 = closestTo(point);
      distance = Math.min(
        distance,
        Math.hypot(point.x - closest.x, point.z - closest.z),
      );
    }
    return distance;
  };
}
