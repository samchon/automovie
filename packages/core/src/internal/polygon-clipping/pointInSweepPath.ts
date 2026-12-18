import type { IAutoMoviePlanarPoint } from "@automovie/interface";

import { planarCross } from "../planar-intersection/planarCross";

/**
 * Place an integer point against a path: 1 inside, 0 on its edge, -1 outside.
 *
 * Ported from `PointInPolygon` of Clipper2, see
 * {@link sweepPolygonDifference}.
 */
export function pointInSweepPath(
  pt: IAutoMoviePlanarPoint,
  path: readonly IAutoMoviePlanarPoint[],
): -1 | 0 | 1 {
  const size: number = path.length;
  if (size < 3) return -1;
  let first: number = 0;
  while (first < size && path[first]!.y === pt.y) ++first;
  if (first === size) return -1;

  const startsAbove: boolean = path[first]!.y < pt.y;
  let above: boolean = startsAbove;
  let inside: boolean = false;
  let step: number = 1;
  while (step < size) {
    while (step < size) {
      const y: number = path[(first + step) % size]!.y;
      if (above ? y >= pt.y : y <= pt.y) break;
      ++step;
    }
    if (step === size) break;
    const at: IAutoMoviePlanarPoint = path[(first + step) % size]!;
    const before: IAutoMoviePlanarPoint = path[(first + step - 1) % size]!;
    if (at.y === pt.y) {
      if (
        at.x === pt.x ||
        (at.y === before.y && pt.x < before.x !== pt.x < at.x)
      )
        return 0;
      ++step;
      continue;
    }
    if (pt.x > before.x && pt.x > at.x) inside = !inside;
    else if (pt.x >= at.x || pt.x >= before.x) {
      const side: number = planarCross(before, at, pt);
      if (side === 0) return 0;
      if (side < 0 === above) inside = !inside;
    }
    above = !above;
    ++step;
  }
  if (above !== startsAbove) {
    const side: number = planarCross(
      path[(first + size - 1) % size]!,
      path[first]!,
      pt,
    );
    if (side === 0) return 0;
    if (side < 0 === above) inside = !inside;
  }
  return inside ? 1 : -1;
}
