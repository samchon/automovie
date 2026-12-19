import type {
  IAutoMoviePlanarPoint,
  IAutoMovieViolationAppendSink,
} from "@automovie/interface";

import { FACET_AREA_EPSILON } from "../built-environment-validation/FACET_AREA_EPSILON";
import { polygonIsSimple } from "../planar-outline/polygonIsSimple";

export function appendRegionDefects(
  region: readonly IAutoMoviePlanarPoint[],
  path: string,
  label: string,
  collector: IAutoMovieViolationAppendSink,
): void {
  if (region.every(lies))
    collector.push("range", path, `${label} needs non-negligible area`, region);
  else if (polygonIsSimple(region) === false)
    collector.push("type", path, `${label} must not cross itself`, region);

  /**
   * Whether the triangle of the first corner, this one and the next lies on a
   * line, as a shell facet is judged; the last corner closes no triangle.
   */
  function lies(point: IAutoMoviePlanarPoint, at: number): boolean {
    if (at === 0 || at + 1 === region.length) return true;
    const first: IAutoMoviePlanarPoint = region[0]!;
    const next: IAutoMoviePlanarPoint = region[at + 1]!;
    const ax: number = point.x - first.x;
    const ay: number = point.y - first.y;
    const bx: number = next.x - first.x;
    const by: number = next.y - first.y;
    const side: number = Math.max(Math.hypot(ax, ay), Math.hypot(bx, by));
    return Math.abs(ax * by - ay * bx) <= FACET_AREA_EPSILON * side * side;
  }
}
