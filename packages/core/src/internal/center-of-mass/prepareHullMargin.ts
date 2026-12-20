import { AutoMovieGeometryMath } from "@automovie/geometry";
import type { IAutoMovieVector3 } from "@automovie/interface";

const prepareNearestHullEdge = AutoMovieGeometryMath.prepareNearestHullEdge;
const preparePointInHull = AutoMovieGeometryMath.preparePointInHull;

/*
 * The signed margin of stability on a support hull: the plan distance to its
 * nearest edge, positive inside an areal hull and negative elsewhere.
 */
export function prepareHullMargin(
  hull: readonly IAutoMovieVector3[],
): (point: IAutoMovieVector3) => number {
  const nearest: ReturnType<typeof prepareNearestHullEdge> =
    prepareNearestHullEdge(hull);
  const inside: (point: IAutoMovieVector3) => boolean =
    preparePointInHull(hull);
  return (point: IAutoMovieVector3): number => {
    const distance: number = nearest(point).distance;
    return hull.length >= 3 && inside(point) ? distance : -distance;
  };
}
