import type { IAutoMoviePlanarPoint } from "@automovie/interface";

import { planDot } from "./planDot";
import { planEdges } from "./planEdges";
import { planMinus } from "./planMinus";

/*
 * Every point where a circle crosses a closed polygon's edges.
 *
 * A circle of zero radius is the pivot itself, which never moves, so it has
 * no crossing; a leaf or hull touching the pivot meets at rest instead. A
 * tangent the rounding puts just outside the circle is missed, and only a
 * graze is lost with it.
 */
export function circleCrossings(
  center: IAutoMoviePlanarPoint,
  radius: number,
  polygon: readonly IAutoMoviePlanarPoint[],
): IAutoMoviePlanarPoint[] {
  const crossings: IAutoMoviePlanarPoint[] = [];
  if (radius === 0) return crossings;
  for (const [from, to] of planEdges(polygon)) {
    const direction: IAutoMoviePlanarPoint = planMinus(to, from);
    const offset: IAutoMoviePlanarPoint = planMinus(from, center);
    const a: number = planDot(direction, direction);
    const b: number = 2 * planDot(offset, direction);
    const c: number = planDot(offset, offset) - radius * radius;
    const discriminant: number = b * b - 4 * a * c;
    if (discriminant < 0) continue;
    const root: number = Math.sqrt(discriminant);
    for (const parameter of [(-b - root) / (2 * a), (-b + root) / (2 * a)])
      if (0 <= parameter && parameter <= 1)
        crossings.push({
          x: from.x + parameter * direction.x,
          y: from.y + parameter * direction.y,
        });
  }
  return crossings;
}
