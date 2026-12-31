import type { IAutoMovieVector2 } from "@automovie/interface";

import { polygonBounds } from "../planar-outline/polygonBounds";
import { ringPairRounding } from "../planar-outline/ringPairRounding";
import { ringsMeet } from "../planar-outline/ringsMeet";
import { upperSum } from "../shape-separation/upperSum";

/**
 * Only a contour covering the first point of another can surround it.
 * Sweep the boxes once, returning null when any two boundaries meet
 * and the nonzero winding rule must instead be applied to their union.
 */
export function glyphNeighbours(
  rings: readonly (readonly IAutoMovieVector2[])[],
): number[][] | null {
  const boxes = rings.map(polygonBounds);
  const order = rings.map((_, i) => i).sort((a, b) => boxes[a]!.min.x - boxes[b]!.min.x);
  let rounding: number = 0;
  for (const bounds of boxes) rounding = Math.max(rounding, ringPairRounding(bounds, bounds));
  const slack: number = upperSum(2 * rounding, rounding);
  const high = boxes.map(({ max }) => ({ x: upperSum(max.x, slack), y: upperSum(max.y, slack) }));
  const neighbours = rings.map((): number[] => []);
  const open = new Set<number>();
  for (const i of order) {
    const a = boxes[i]!;
    for (const j of open) {
      const b = boxes[j]!;
      if (high[j]!.x < a.min.x) {
        open.delete(j);
        continue;
      }
      if (high[i]!.y < b.min.y || high[j]!.y < a.min.y) continue;
      if (ringsMeet(rings[i]!, rings[j]!, false, a, b)) return null;
      if (a.min.x <= b.min.x && a.max.x >= b.max.x && a.min.y <= b.min.y && a.max.y >= b.max.y)
        neighbours[j]!.push(i);
      if (b.min.x <= a.min.x && b.max.x >= a.max.x && b.min.y <= a.min.y && b.max.y >= a.max.y)
        neighbours[i]!.push(j);
    }
    open.add(i);
  }
  return neighbours;
}
