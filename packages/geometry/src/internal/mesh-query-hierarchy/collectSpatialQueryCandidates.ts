import type {
  IAutoMovieMeshQueryHierarchy,
  IAutoMovieSpatialQueryEntry,
} from "@automovie/interface";

import type { ISpatialQueryPlane } from "./ISpatialQueryPlane";

export function collectSpatialQueryCandidates<
  T extends IAutoMovieSpatialQueryEntry,
>(
  hierarchy: IAutoMovieMeshQueryHierarchy<T>,
  subject: IAutoMovieSpatialQueryEntry,
  // Omit the width only for overlaps whose order no reader observes.
  width: number | undefined,
  population: "overlap" | "shared-cell",
  // Drops the overlapping entries whose boxes stay off this plane.
  plane?: ISpatialQueryPlane,
  // Gap between two boxes that still counts as overlap, in metres.
  gap: number = 0,
): T[] {
  const cell: number = width ?? Infinity;
  if (cell <= 0)
    throw new Error("Spatial candidate ordering needs a positive cell width.");
  const sharedCell: boolean = population === "shared-cell";
  const sLow0: number = sharedCell
    ? Math.floor(subject.low[0]! / cell)
    : subject.low[0]!;
  const sLow1: number = sharedCell
    ? Math.floor(subject.low[1]! / cell)
    : subject.low[1]!;
  const sLow2: number = sharedCell
    ? Math.floor(subject.low[2]! / cell)
    : subject.low[2]!;
  const sHigh0: number = sharedCell
    ? Math.floor(subject.high[0]! / cell)
    : subject.high[0]!;
  const sHigh1: number = sharedCell
    ? Math.floor(subject.high[1]! / cell)
    : subject.high[1]!;
  const sHigh2: number = sharedCell
    ? Math.floor(subject.high[2]! / cell)
    : subject.high[2]!;

  const candidates: T[] = [];
  const pending: IAutoMovieMeshQueryHierarchy<T>[] = [hierarchy];
  if (sharedCell) {
    while (pending.length > 0) {
      const node: IAutoMovieMeshQueryHierarchy<T> = pending.pop()!;
      if (node.type !== "leaf" && node.type !== "branch")
        throw new Error("Mesh query hierarchy needs a leaf or branch node.");
      const nl: number[] = node.low;
      const nh: number[] = node.high;
      if (
        Math.floor(nh[0]! / cell) < sLow0 ||
        Math.floor(nl[0]! / cell) > sHigh0 ||
        Math.floor(nh[1]! / cell) < sLow1 ||
        Math.floor(nl[1]! / cell) > sHigh1 ||
        Math.floor(nh[2]! / cell) < sLow2 ||
        Math.floor(nl[2]! / cell) > sHigh2
      )
        continue;
      if (node.type === "leaf") {
        const tris: T[] = node.triangles;
        for (let i: number = 0; i < tris.length; ++i) {
          const entry: T = tris[i]!;
          const el: number[] = entry.low;
          const eh: number[] = entry.high;
          if (
            Math.floor(eh[0]! / cell) >= sLow0 &&
            Math.floor(el[0]! / cell) <= sHigh0 &&
            Math.floor(eh[1]! / cell) >= sLow1 &&
            Math.floor(el[1]! / cell) <= sHigh1 &&
            Math.floor(eh[2]! / cell) >= sLow2 &&
            Math.floor(el[2]! / cell) <= sHigh2
          )
            candidates.push(entry);
        }
      } else {
        pending.push(node.left, node.right);
      }
    }
  } else {
    while (pending.length > 0) {
      const node: IAutoMovieMeshQueryHierarchy<T> = pending.pop()!;
      if (node.type !== "leaf" && node.type !== "branch")
        throw new Error("Mesh query hierarchy needs a leaf or branch node.");
      const nl: number[] = node.low;
      const nh: number[] = node.high;
      if (
        nh[0]! + gap < sLow0 ||
        nl[0]! - gap > sHigh0 ||
        nh[1]! + gap < sLow1 ||
        nl[1]! - gap > sHigh1 ||
        nh[2]! + gap < sLow2 ||
        nl[2]! - gap > sHigh2 ||
        (plane !== undefined && missesPlane(nl, nh, plane))
      )
        continue;
      if (node.type === "leaf") {
        const tris: T[] = node.triangles;
        for (let i: number = 0; i < tris.length; ++i) {
          const entry: T = tris[i]!;
          const el: number[] = entry.low;
          const eh: number[] = entry.high;
          if (
            eh[0]! + gap >= sLow0 &&
            el[0]! - gap <= sHigh0 &&
            eh[1]! + gap >= sLow1 &&
            el[1]! - gap <= sHigh1 &&
            eh[2]! + gap >= sLow2 &&
            el[2]! - gap <= sHigh2 &&
            (plane === undefined || !missesPlane(el, eh, plane))
          )
            candidates.push(entry);
        }
      } else {
        pending.push(node.left, node.right);
      }
    }
  }
  const len: number = candidates.length;
  if (len < 2 || width === undefined) return candidates;

  const f0: number = sharedCell ? sLow0 : Math.floor(sLow0 / cell);
  const f1: number = sharedCell ? sLow1 : Math.floor(sLow1 / cell);
  const f2: number = sharedCell ? sLow2 : Math.floor(sLow2 / cell);
  const c0: Float64Array = new Float64Array(len);
  const c1: Float64Array = new Float64Array(len);
  const c2: Float64Array = new Float64Array(len);
  const order: number[] = new Array<number>(len);
  for (let i: number = 0; i < len; ++i) {
    const el: number[] = candidates[i]!.low;
    const g0: number = Math.floor(el[0]! / cell);
    const g1: number = Math.floor(el[1]! / cell);
    const g2: number = Math.floor(el[2]! / cell);
    c0[i] = g0 > f0 ? g0 : f0;
    c1[i] = g1 > f1 ? g1 : f1;
    c2[i] = g2 > f2 ? g2 : f2;
    order[i] = i;
  }
  order.sort((a: number, b: number): number => {
    if (c0[a]! < c0[b]!) return -1;
    if (c0[a]! > c0[b]!) return 1;
    if (c1[a]! < c1[b]!) return -1;
    if (c1[a]! > c1[b]!) return 1;
    if (c2[a]! < c2[b]!) return -1;
    if (c2[a]! > c2[b]!) return 1;
    return candidates[a]!.ordinal - candidates[b]!.ordinal;
  });
  const out: T[] = new Array<T>(len);
  for (let i: number = 0; i < len; ++i) out[i] = candidates[order[i]!]!;
  return out;
}

/** Whether a box lies wholly on one side of the plane, farther than its slack. */
function missesPlane(
  low: readonly number[], high: readonly number[], plane: ISpatialQueryPlane,
): boolean {
  const n: readonly number[] = plane.normal;
  const p: readonly number[] = plane.point;
  const n0: number = n[0]!;
  const n1: number = n[1]!;
  const n2: number = n[2]!;
  const from0: number = n0 * (low[0]! - p[0]!);
  const from1: number = n1 * (low[1]! - p[1]!);
  const from2: number = n2 * (low[2]! - p[2]!);
  const to0: number = n0 * (high[0]! - p[0]!);
  const to1: number = n1 * (high[1]! - p[1]!);
  const to2: number = n2 * (high[2]! - p[2]!);
  return (
    (n0 > 0 ? from0 : to0) + (n1 > 0 ? from1 : to1) + (n2 > 0 ? from2 : to2) > plane.slack ||
    (n0 > 0 ? to0 : from0) + (n1 > 0 ? to1 : from1) + (n2 > 0 ? to2 : from2) < -plane.slack
  );
}
