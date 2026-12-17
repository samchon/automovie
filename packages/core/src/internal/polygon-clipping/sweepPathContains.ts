import type { IAutoMoviePlanarPoint } from "@automovie/interface";

import type { IPolygonSweep } from "./IPolygonSweep";
import { measureSweepBounds } from "./measureSweepBounds";
import { pointInSweepPath } from "./pointInSweepPath";

/**
 * Whether the `outer` output path holds the `inner` one, tolerating the micro
 * crossings that rounding to the grid leaves.
 *
 * Two corners on the same side decide. When none agree, the paths lose their
 * axis-aligned collinear corners and the test repeats, ending at the middle of
 * the inner bounds. Ported from `Path2ContainsPath1` of Clipper2, see
 * {@link sweepPolygonDifference}.
 */
export function sweepPathContains(
  inner: IPolygonSweep.IOutPoint,
  outer: IPolygonSweep.IOutPoint,
): boolean {
  const raw: number = agreement(cornersOf(inner), cornersOf(outer));
  if (Math.abs(raw) === 2) return raw > 0;
  const corners: IAutoMoviePlanarPoint[] = tidy(inner);
  const path: IAutoMoviePlanarPoint[] = tidy(outer);
  const tidied: number = agreement(corners, path);
  if (tidied !== 1) return tidied > 0;
  const { minX, minY, maxX, maxY }: IPolygonSweep.IBounds =
    measureSweepBounds(corners);
  return (
    pointInSweepPath({ x: (minX + maxX) / 2, y: (minY + maxY) / 2 }, path) === 1
  );
}

/** 2 or -2 when two corners agree on a side, else the last side seen. */
function agreement(
  corners: readonly IAutoMoviePlanarPoint[],
  path: readonly IAutoMoviePlanarPoint[],
): number {
  let last: number = 0;
  for (const corner of corners) {
    const side: number = pointInSweepPath(corner, path);
    if (side === 0) continue;
    if (side === last) return 2 * side;
    last = side;
  }
  return last;
}

function cornersOf(start: IPolygonSweep.IOutPoint): IAutoMoviePlanarPoint[] {
  const corners: IAutoMoviePlanarPoint[] = [];
  let at: IPolygonSweep.IOutPoint = start;
  do {
    corners.push(at.pt);
    at = at.next;
  } while (at !== start);
  return corners;
}

/** Drop corners in the middle of a vertical or horizontal run. */
function tidy(start: IPolygonSweep.IOutPoint): IAutoMoviePlanarPoint[] {
  function straight(
    before: IAutoMoviePlanarPoint,
    at: IAutoMoviePlanarPoint,
    after: IAutoMoviePlanarPoint,
  ): boolean {
    return (
      (at.x === after.x && at.x === before.x) ||
      (at.y === after.y && at.y === before.y)
    );
  }
  let at: IPolygonSweep.IOutPoint = start;
  while (at.next !== start && straight(at.prev.pt, at.pt, at.next.pt))
    at = at.next;
  const path: IAutoMoviePlanarPoint[] = [at.pt];
  let last: IAutoMoviePlanarPoint = at.pt;
  for (at = at.next; at !== start; at = at.next)
    if (!straight(last, at.pt, at.next.pt)) {
      path.push(at.pt);
      last = at.pt;
    }
  return path;
}
