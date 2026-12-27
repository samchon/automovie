import type {
  IAutoMovieSweepSectionPolygon,
  IAutoMovieVector2,
} from "@automovie/interface";

import { arcSegments } from "../model-form/arcSegments";
import { ellipseAxes } from "../model-form/ellipseAxes";
import { outlinePoints } from "../model-form/outlinePoints";
import { outlineWays } from "../model-form/outlineWays";

/**
 * Corners of the polygons that follow each other in a sweep.
 *
 * The arcs and the bows that stand in one place of every polygon take equally many
 * edges, the most that one of them needs, so that each corner runs to the same corner
 * of the next.
 */
export function drawSweepPolygons(
  polygons: readonly IAutoMovieSweepSectionPolygon[],
  deviation: number,
): IAutoMovieVector2[][] {
  const edges: number[] = [];
  for (const { points } of polygons) {
    const ways: readonly (readonly IAutoMovieVector2[])[] | null =
      points.some((item) => "bow" in item)
        ? outlineWays(points, deviation)
        : null;
    points.forEach((item, i) => {
      if ("x" in item) return;
      const needed: number = "center" in item
        ? arcSegments(item, ellipseAxes(item), deviation)
        : ways![i]!.length + 1;
      edges[i] = Math.max(edges[i] ?? 0, needed);
    });
  }
  return polygons.map(({ points }) =>
    outlinePoints(
      points.map((item, i) =>
        "x" in item ? item : { ...item, segments: edges[i]! },
      ),
    ),
  );
}
