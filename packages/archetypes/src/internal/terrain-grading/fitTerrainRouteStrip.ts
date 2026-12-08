import {
  AutoMovieEngineGeometry,
  AutoMovieEnginePlanarArea,
} from "@automovie/engine";
import type {
  AutoMovieRingPlacement,
  IAutoMoviePlanarPoint,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { ITerrainGradeSegment } from "./ITerrainGradeSegment";

/**
 * Whether a segment's butt-ended strip lies on parcel land. A butt-ended strip
 * can meet a rim at a door or parcel boundary.
 *
 * @param segment The graded segment.
 * @param radius The strip's half width, metres.
 * @param placement The parcel's outer ring placement of a plan point.
 * @param obstructions Convex pieces of the parcel's holes.
 * @returns False when a strip corner lies outside the parcel or the strip
 *   overlaps a hole with more than rounding area.
 */
export function fitTerrainRouteStrip(
  segment: ITerrainGradeSegment,
  radius: number,
  placement: (x: number, z: number) => AutoMovieRingPlacement,
  obstructions: readonly IAutoMovieVector3[][],
): boolean {
  const { from, to, length }: ITerrainGradeSegment = segment;
  const alongX: number = (to.x - from.x) / length;
  const alongZ: number = (to.z - from.z) / length;
  const acrossX: number = -alongZ;
  const acrossZ: number = alongX;
  for (const end of [from, to])
    for (const side of [-radius, radius])
      if (
        placement(end.x + acrossX * side, end.z + acrossZ * side) === "outside"
      )
        return false;

  const strip: readonly (readonly [number, number])[] = [
    [0, -radius],
    [length, -radius],
    [length, radius],
    [0, radius],
  ];
  // Local metre coordinates avoid area cancellation at a translated parcel.
  for (const obstruction of obstructions) {
    const local: [number, number][] = obstruction.map(
      (vertex: IAutoMovieVector3): [number, number] => {
        const x: number = vertex.x - from.x;
        const z: number = vertex.z - from.z;
        return [x * alongX + z * alongZ, x * acrossX + z * acrossZ];
      },
    );
    const intersection: [number, number][] =
      AutoMovieEngineGeometry.intersectConvexPolygons(local, strip);
    const area: number = Math.abs(
      AutoMovieEnginePlanarArea.measure(
        intersection.map(
          ([x, y]: [number, number]): IAutoMoviePlanarPoint => ({ x, y }),
        ),
      ),
    );
    // Each shoelace term is bounded by length times radius in the clipped frame.
    if (area > Number.EPSILON * intersection.length * length * radius)
      return false;
  }
  return true;
}
