import type { IAutoMoviePropBox, IAutoMovieVector3 } from "@automovie/interface";

import { weldDistance } from "../mesh-topology/weldDistance";
import { propBoundsOverlap } from "../prop-staging/propBoundsOverlap";
import { segmentSegmentDistance } from "../segment-geometry/segmentDistanceOperations";
import type { IServiceRun } from "./IServiceRun";

/**
 * Whether two round runs occupy one volume anywhere but in a fitting they share.
 *
 * Two spans overlap where their centre lines come nearer than the sum of the
 * radii. The squared distance of two spans is a convex function of the places
 * along them, so the overlap of one pair of spans is one connected piece, and
 * two pairs that share a route point are joined where that point lies within the
 * sum of the radii of the other span. The overlap joined in this way to a common
 * node is the fitting. Every other overlap is a clash, and so is a run that
 * never leaves the fitting: one that turns or ends inside the other run, or
 * stays joined to it up to a second common node.
 *
 * Runs that only touch do not clash; the coordinates' rounding is allowed for.
 */
export function serviceRunsClash(left: IServiceRun, right: IServiceRun): boolean {
  let extent: number = 0;
  for (const { route } of [left, right])
    for (const point of route)
      extent = Math.max(extent, Math.abs(point.x), Math.abs(point.y), Math.abs(point.z));
  const slack: number = weldDistance(extent);
  const reach: number = left.radius + right.radius - slack;
  const columns: number = right.boxes.length;

  const overlaps: Set<number> = new Set();
  left.boxes.forEach((box: IAutoMoviePropBox, i: number): void =>
    right.boxes.forEach((other: IAutoMoviePropBox, j: number): void => {
      if (
        propBoundsOverlap(box, other) &&
        segmentSegmentDistance(left.route[i]!, left.route[i + 1]!, right.route[j]!, right.route[j + 1]!) < reach
      )
        overlaps.add(i * columns + j);
    }));
  if (overlaps.size === 0) return false;

  // Route points of both runs that belong to one common node.
  const common: [number, number][] = [];
  left.ends.forEach((node: string | undefined, a: number): void =>
    right.ends.forEach((other: string | undefined, b: number): void => {
      if (node !== undefined && node === other)
        common.push([a * left.boxes.length, b * columns]);
    }));
  if (common.length === 0) return true;

  function apart(point: IAutoMovieVector3, run: IServiceRun, span: number): number {
    return segmentSegmentDistance(point, point, run.route[span]!, run.route[span + 1]!);
  }
  const fitted: Set<number> = new Set();
  /** Collect the overlap joined to one common node. */
  function flood([a, b]: [number, number]): Set<number> {
    const reached: Set<number> = new Set();
    const waiting: [number, number][] = [];
    function enter(i: number, j: number): void {
      const cell: number = i * columns + j;
      if (!overlaps.has(cell) || reached.has(cell)) return;
      reached.add(cell);
      waiting.push([i, j]);
    }
    if (meets(a, b)) enter(Math.min(a, left.boxes.length - 1), Math.min(b, columns - 1));
    while (waiting.length !== 0) {
      const [i, j]: [number, number] = waiting.pop()!;
      if (i > 0 && apart(left.route[i]!, right, j) < reach) enter(i - 1, j);
      if (i + 1 < left.boxes.length && apart(left.route[i + 1]!, right, j) < reach) enter(i + 1, j);
      if (j > 0 && apart(right.route[j]!, left, i) < reach) enter(i, j - 1);
      if (j + 1 < columns && apart(right.route[j + 1]!, left, i) < reach) enter(i, j + 1);
    }
    return reached;
  }
  function meets(a: number, b: number): boolean {
    const p: IAutoMovieVector3 = left.route[a]!;
    const q: IAutoMovieVector3 = right.route[b]!;
    return segmentSegmentDistance(p, p, q, q) < reach;
  }
  for (const [a, b] of common) {
    const reached: Set<number> = flood([a, b]);
    for (const [c, d] of common)
      if (
        c !== a &&
        d !== b &&
        meets(c, d) &&
        reached.has(Math.min(c, left.boxes.length - 1) * columns + Math.min(d, columns - 1))
      )
        return true;
    for (const cell of reached) fitted.add(cell);
  }
  if (overlaps.size !== fitted.size) return true;

  /** Whether a point of `run` that is at no common node lies inside `other`. */
  function enters(run: IServiceRun, other: IServiceRun, fittings: ReadonlySet<number>): boolean {
    return run.route.some((point: IAutoMovieVector3, index: number): boolean =>
      !fittings.has(index) &&
      other.boxes.some((_: IAutoMoviePropBox, span: number): boolean =>
        apart(point, other, span) < other.radius - slack));
  }
  return (
    enters(left, right, new Set(common.map(([a]: [number, number]): number => a))) ||
    enters(right, left, new Set(common.map(([, b]: [number, number]): number => b)))
  );
}
