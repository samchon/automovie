import type { IAutoMovieSweepSectionPolygon, IAutoMovieVector2 } from "@automovie/interface";

import { arcSegments } from "../model-form/arcSegments";
import { ellipseAxes } from "../model-form/ellipseAxes";
import { outlinePoints } from "../model-form/outlinePoints";

/**
 * Corners of the polygons that follow each other in a sweep.
 *
 * The arcs that stand in one place of every polygon take equally many edges, the most
 * that one of them needs, so that each corner runs to the same corner of the next.
 */
export function drawSweepPolygons(
  polygons: readonly IAutoMovieSweepSectionPolygon[],
  deviation: number,
): IAutoMovieVector2[][] {
  const edges: number[] = [];
  for (const { points } of polygons)
    points.forEach((item, i) => {
      if ("center" in item)
        edges[i] = Math.max(edges[i] ?? 0, arcSegments(item, ellipseAxes(item), deviation));
    });
  return polygons.map(({ points }) =>
    outlinePoints(points.map((item, i) => "center" in item ? { ...item, segments: edges[i]! } : item)));
}
