import { AutoMovieGeometryPlanarHull } from "@automovie/geometry";
import type { IAutoMovieVector2 } from "@automovie/interface";

import type { ISection } from "./ISection";

const hullOf = AutoMovieGeometryPlanarHull.prepareVertices("x", "y");
const lengthOf = AutoMovieGeometryPlanarHull.prepareBoundaryLength("x", "y");

export function section(points: readonly IAutoMovieVector2[]): ISection {
  const hull: IAutoMovieVector2[] = hullOf([...points]);
  const widest: IAutoMovieVector2 = hull.reduce((best, one) => one.y > best.y ? one : best);
  return {
    points,
    hull,
    front: Math.max(...hull.map(({ x }) => x)),
    back: Math.min(...hull.map(({ x }) => x)),
    lateral: widest.y,
    medial: Math.min(...hull.map(({ y }) => y)),
    widest: widest.x,
    girth: lengthOf(hull),
  };
}
