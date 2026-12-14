import type {
  IAutoMoviePlanarPoint,
  IAutoMovieViolationAppendSink,
} from "@automovie/interface";

import {
  AutoMovieCoreBuiltPlanarEpsilon,
} from "../../architecture/AutoMovieCoreBuiltPlanarEpsilon";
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

  if (polygonShortestEdge(outline) <= AutoMovieCoreBuiltPlanarEpsilon) {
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
