import type { IAutoMoviePlanarPoint } from "@automovie/interface";

import { planDot } from "./planDot";
import { planEdges } from "./planEdges";
import { planMinus } from "./planMinus";

/*
 * Whether two convex plan polygons share a point, by separating axes.
 *
 * The axes are each edge's normal and, for a polygon collapsed to a segment,
 * also its direction, because two collinear segments project onto their shared
 * normal as one value. Touching counts as meeting.
 */
export function polygonsMeet(
  first: readonly IAutoMoviePlanarPoint[],
  second: readonly IAutoMoviePlanarPoint[],
): boolean {
  const axes: IAutoMoviePlanarPoint[] = [];
  for (const polygon of [first, second]) {
    for (const [from, to] of planEdges(polygon)) {
      const edge: IAutoMoviePlanarPoint = planMinus(to, from);
      axes.push({ x: -edge.y, y: edge.x });
      if (polygon.length === 2) axes.push(edge);
    }
  }
  return axes.every((axis: IAutoMoviePlanarPoint): boolean => {
    const left: number[] = first.map((point: IAutoMoviePlanarPoint): number =>
      planDot(point, axis),
    );
    const right: number[] = second.map((point: IAutoMoviePlanarPoint): number =>
      planDot(point, axis),
    );
    return (
      Math.max(...left) >= Math.min(...right) &&
      Math.max(...right) >= Math.min(...left)
    );
  });
}
