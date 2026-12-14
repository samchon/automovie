import type {
  IAutoMoviePlanarPoint,
  IAutoMovieVector3,
} from "@automovie/interface";

import {
  prepareConvexHull2D,
} from "../convex-hull/hullQueries/prepareConvexHull2D";
import { planPoint } from "./planPoint";

/*
 * The counter-clockwise plan hull of world points, planar `y` holding world Z.
 */
export function preparePlanarHull(): (
  points: readonly IAutoMovieVector3[],
) => IAutoMoviePlanarPoint[] {
  const hull: (points: readonly IAutoMovieVector3[]) => IAutoMovieVector3[] =
    prepareConvexHull2D();
  return (points: readonly IAutoMovieVector3[]): IAutoMoviePlanarPoint[] =>
    hull(points).map(planPoint);
}
