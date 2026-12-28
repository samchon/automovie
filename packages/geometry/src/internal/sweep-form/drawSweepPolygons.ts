import type {
  IAutoMovieModelEllipticArc,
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
  const solvedRadii: (Map<number, IAutoMovieVector2> | null)[] = new Array<
    Map<number, IAutoMovieVector2> | null
  >(polygons.length);
  for (let p: number = 0; p < polygons.length; ++p) {
    const { points } = polygons[p]!;
    const ways: readonly (readonly IAutoMovieVector2[])[] | null =
      points.some((item) => "bow" in item)
        ? outlineWays(points, deviation)
        : null;
    let radiiMap: Map<number, IAutoMovieVector2> | null = null;
    for (let i: number = 0; i < points.length; ++i) {
      const item = points[i]!;
      if ("x" in item) continue;
      let needed: number;
      if ("center" in item) {
        const solved: IAutoMovieVector2 = ellipseAxes(item);
        (radiiMap ??= new Map<number, IAutoMovieVector2>()).set(i, solved);
        needed = arcSegments(item, solved, deviation);
      } else {
        needed = ways![i]!.length + 1;
      }
      edges[i] = Math.max(edges[i] ?? 0, needed);
    }
    solvedRadii[p] = radiiMap;
  }
  return polygons.map(({ points }, p) => {
    const radiiMap: Map<number, IAutoMovieVector2> | null = solvedRadii[p]!;
    return outlinePoints(
      points.map((item, i) => {
        if ("x" in item) return item;
        if ("center" in item) {
          const arc: IAutoMovieModelEllipticArc = {
            ...item,
            radii: radiiMap!.get(i)!,
            segments: edges[i]!,
          };
          return arc;
        }
        return { ...item, segments: edges[i]! };
      }),
    );
  });
}
