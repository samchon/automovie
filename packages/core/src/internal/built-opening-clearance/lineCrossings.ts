import type { IAutoMoviePlanarPoint } from "@automovie/interface";

import { planCross } from "./planCross";
import { planEdges } from "./planEdges";
import { planMinus } from "./planMinus";

/*
 * Every distance `d` at which `point + d * step` lies on a closed polygon's
 * edges, skipping edges parallel to the step, whose contacts are their end
 * vertices' own events.
 */
export function lineCrossings(
  point: IAutoMoviePlanarPoint,
  step: IAutoMoviePlanarPoint,
  polygon: readonly IAutoMoviePlanarPoint[],
): number[] {
  const travels: number[] = [];
  for (const [from, to] of planEdges(polygon)) {
    const edge: IAutoMoviePlanarPoint = planMinus(to, from);
    const denominator: number = planCross(step, edge);
    if (denominator === 0) continue;
    const gap: IAutoMoviePlanarPoint = planMinus(from, point);
    const along: number = planCross(gap, step) / denominator;
    if (0 <= along && along <= 1)
      travels.push(planCross(gap, edge) / denominator);
  }
  return travels;
}
