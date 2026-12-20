import type {
  IAutoMoviePlanarPoint,
  IAutoMovieViolationAppendSink,
} from "@automovie/interface";

import {
  BUILT_PLANAR_EPSILON,
} from "../built-environment-limits/BUILT_PLANAR_EPSILON";
import { polygonShortestEdge } from "../planar-outline/polygonShortestEdge";

export function outlineIsClosed(
  outline: readonly IAutoMoviePlanarPoint[],
  least: number,
  path: string,
  label: string,
  collector: IAutoMovieViolationAppendSink,
): boolean {
  if (outline.length < least) {
    collector.push(
      "range",
      path,
      `${label} needs at least ${least} points, but had ${outline.length}`,
      outline.length,
    );
    return false;
  }

  if (polygonShortestEdge(outline) <= BUILT_PLANAR_EPSILON) {
    collector.push(
      "range",
      path,
      `${label} must not repeat a point at consecutive corners`,
      outline,
    );
    return false;
  }
  return true;
}
