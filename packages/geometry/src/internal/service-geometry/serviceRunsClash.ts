import type {
  IAutoMoviePropBox,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import { weldDistance } from "../mesh-topology/weldDistance";
import { propBoundsOverlap } from "../prop-staging/propBoundsOverlap";
import type { ISurfaceGap } from "../surface-gap/ISurfaceGap";
import type { ISurfaceGapBody } from "../surface-gap/ISurfaceGapBody";
import type { ISurfaceGapWorkspace } from "../surface-gap/ISurfaceGapWorkspace";
import { createSurfaceGap } from "../surface-gap/createSurfaceGap";
import { readSurfaceGap } from "../surface-gap/readSurfaceGap";
import type { IServiceRun } from "./IServiceRun";

/** The solids of a run stand in the axes of the world. */
const WORLD: IAutoMovieRigidTransform = {
  position: { x: 0, y: 0, z: 0 },
  rotation: { x: 0, y: 0, z: 0, w: 1 },
};

/**
 * Whether two runs occupy one volume anywhere but in a fitting they share.
 *
 * Two stretches of convex section are convex solids, so the overlap of one pair of them is one
 * connected piece, and two pairs that share a route point are joined where the
 * section at that point overlaps the other stretch. An outline with a hollow is compared by its convex
 * parts, and what of it overlaps one stretch counts as one piece. The overlap joined in this way to a common
 * node is the fitting. Every other overlap is a clash, and so is a run that
 * never leaves the fitting: one that turns or ends inside the other run, or
 * stays joined to it up to a second common node.
 *
 * Runs that only touch do not clash; the coordinates' rounding is allowed for.
 *
 * @param work Made by `createSurfaceGapWorkspace` for the solids of both runs among others.
 */
export function serviceRunsClash(
  left: IServiceRun,
  right: IServiceRun,
  work: ISurfaceGapWorkspace,
): boolean {
  let extent: number = 0;
  for (const { route } of [left, right])
    for (const point of route)
      extent =
        Math.max(extent, Math.abs(point.x), Math.abs(point.y), Math.abs(point.z));
  const slack: number = weldDistance(extent);
  const columns: number = right.spans.length;
  const gap: ISurfaceGap = createSurfaceGap();
  const overlap = (
    a: ISurfaceGapBody | undefined,
    b: ISurfaceGapBody | undefined,
  ): boolean =>
    a !== undefined &&
      b !== undefined &&
      readSurfaceGap(a, WORLD, b, WORLD, 0, work, gap) &&
      gap.distance < -slack;

  const overlaps: Set<number> = new Set();
  left.boxes.forEach((box: IAutoMoviePropBox, i: number): void =>
    right.boxes.forEach((other: IAutoMoviePropBox, j: number): void => {
      if (
        propBoundsOverlap(box, other) &&
        overlap(left.spans[i], right.spans[j])
      )
        overlaps.add(i * columns + j);
    }));
  if (overlaps.size === 0) return false;

  // Route points of both runs that belong to one common node.
  const common: [number, number][] = [];
  left.ends.forEach((node: string | undefined, a: number): void =>
    right.ends.forEach((other: string | undefined, b: number): void => {
      if (node !== undefined && node === other)
        common.push([a * left.spans.length, b * columns]);
    }));
  if (common.length === 0) return true;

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
    if (meets(a, b))
      enter(Math.min(a, left.spans.length - 1), Math.min(b, columns - 1));
    while (waiting.length !== 0) {
      const [i, j]: [number, number] = waiting.pop()!;
      if (i > 0 && overlap(left.joints[i], right.spans[j])) enter(i - 1, j);
      if (
        i + 1 < left.spans.length &&
        overlap(left.joints[i + 1], right.spans[j])
      )
        enter(i + 1, j);
      if (j > 0 && overlap(left.spans[i], right.joints[j])) enter(i, j - 1);
      if (j + 1 < columns && overlap(left.spans[i], right.joints[j + 1]))
        enter(i, j + 1);
    }
    return reached;
  }
  /** Whether an end of the one lies in the end of the other. Two flat ends in one plane have no depth. */
  function meets(a: number, b: number): boolean {
    return overlap(left.joints[a], right.spans[Math.min(b, columns - 1)]) ||
      overlap(left.spans[Math.min(a, left.spans.length - 1)], right.joints[b]);
  }
  for (const [a, b] of common) {
    const reached: Set<number> = flood([a, b]);
    for (const [c, d] of common)
      if (
        c !== a &&
        d !== b &&
        meets(c, d) &&
        reached.has(Math.min(c, left.spans.length - 1) * columns + Math.min(d, columns - 1))
      )
        return true;
    for (const cell of reached) fitted.add(cell);
  }
  if (overlaps.size !== fitted.size) return true;

  /** Whether a point of `run` that is at no common node lies inside `other`. */
  function enters(
    run: IServiceRun,
    other: IServiceRun,
    fittings: ReadonlySet<number>,
  ): boolean {
    return run.places.some((place: ISurfaceGapBody, index: number): boolean =>
      !fittings.has(index) && other.spans.some((
        span: ISurfaceGapBody,
      ): boolean => overlap(place, span)));
  }
  return (
    enters(left, right, new Set(common.map(([a]: [number, number]): number => a))) ||
    enters(right, left, new Set(common.map(([, b]: [number, number]): number => b)))
  );
}
