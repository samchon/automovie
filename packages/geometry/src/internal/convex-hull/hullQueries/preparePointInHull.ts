import type { IAutoMovieVector3 } from "@automovie/interface";

import { nestedCoordinateRounding } from "../../scalar-arithmetic/nestedCoordinateRounding";
import { prepareHullSide } from "./prepareHullSide";

/**
 * Prepare a test of a point inside or on a counter-clockwise XZ hull.
 *
 * A point counts as on an edge when no more than the rounding of its own and
 * the hull's coordinates puts it outside. Always `false` for a hull of fewer
 * than three vertices.
 */
export function preparePointInHull(
  hull: readonly IAutoMovieVector3[],
): (point: IAutoMovieVector3) => boolean {
  if (hull.length < 3) return (): boolean => false;
  let reach: number = 0;
  const edges: IHullEdge[] = hull.map(
    (corner: IAutoMovieVector3, i: number): IHullEdge => {
      const next: IAutoMovieVector3 = hull[(i + 1) % hull.length]!;
      reach = Math.max(reach, Math.abs(corner.x), Math.abs(corner.z));
      return {
        side: prepareHullSide(corner, next),
        size: Math.abs(next.x - corner.x) + Math.abs(next.z - corner.z),
      };
    },
  );
  return (point: IAutoMovieVector3): boolean => {
    // Both ends of the edge and the point move by this much on each axis.
    const rounding: number =
      2 *
      nestedCoordinateRounding(
        Math.max(reach, Math.abs(point.x), Math.abs(point.z)),
      );
    return edges.every(
      ({ side, size }: IHullEdge): boolean => side(point) >= -rounding * size,
    );
  };
}

interface IHullEdge {
  /** Offset of a point to the left of the edge times the edge's length. */
  readonly side: (point: IAutoMovieVector3) => number;

  /** Sum of the edge's absolute components, metres. */
  readonly size: number;
}
