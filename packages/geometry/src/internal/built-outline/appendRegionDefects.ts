import type {
  IAutoMoviePlanarPoint,
  IAutoMovieViolationAppendSink,
} from "@automovie/interface";

import {
  BUILT_PLANAR_EPSILON,
} from "../built-environment-limits/BUILT_PLANAR_EPSILON";
import {
  measureDoubledPlanarArea,
} from "../planar-area/measureDoubledPlanarArea";
import { polygonIsSimple } from "../planar-outline/polygonIsSimple";

export function appendRegionDefects(
  region: readonly IAutoMoviePlanarPoint[],
  path: string,
  label: string,
  collector: IAutoMovieViolationAppendSink,
): void {
  const area: number = measureDoubledPlanarArea(region);
  if (Math.abs(area) <= BUILT_PLANAR_EPSILON)
    collector.push("range", path, `${label} needs non-negligible area`, region);
  else if (polygonIsSimple(region) === false)
    collector.push("type", path, `${label} must not cross itself`, region);
}
