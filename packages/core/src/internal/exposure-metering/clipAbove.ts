import type { IAutoMovieVector3 } from "@automovie/interface";

import { clipPlanarPolygonEdge } from "../planar-region/clipPlanarPolygonEdge";
import { add } from "../vectors/vector3/add";
import { dot } from "../vectors/vector3/dot";
import { scale } from "../vectors/vector3/scale";
import { subtract } from "../vectors/vector3/subtract";

/*
 * Clip a polygon, given as vectors from the point, to the half-space where
 * `dot(v, normal) >= 0`.
 */
export function clipAbove(
  polygon: readonly IAutoMovieVector3[],
  normal: IAutoMovieVector3,
): IAutoMovieVector3[] {
  return clipPlanarPolygonEdge(
    polygon,
    (point: IAutoMovieVector3): number => dot(point, normal),
    0,
    (
      from: IAutoMovieVector3,
      to: IAutoMovieVector3,
      here: number,
      there: number,
    ): IAutoMovieVector3 =>
      add(from, scale(subtract(to, from), here / (here - there))),
  );
}
