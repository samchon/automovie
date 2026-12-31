import type { IAutoMoviePolygonBounds, IAutoMovieVector2 } from "@automovie/interface";

import { classifyRayEdge } from "./classifyRayEdge";
import { contactMidpoint } from "./contactMidpoint";
import { placeInRing } from "./placeInRing";
import { pointOnSegment } from "./pointOnSegment";
import { polygonBounds } from "./polygonBounds";
import { ringPairRounding } from "./ringPairRounding";
import { segmentsMeet } from "./segmentsMeet";

export function polygonInside(
  inner: readonly IAutoMovieVector2[],
  outer: readonly IAutoMovieVector2[],
  observe?: {
    readonly onBuild?: () => void;
    readonly onVisit?: () => void;
    readonly onEdgeTest?: () => void;
  },
): boolean {
  if (!inner.length) return true;
  if (!outer.length) return false;
  const subject: IAutoMoviePolygonBounds.IResult = polygonBounds(inner);
  const host: IAutoMoviePolygonBounds.IResult = polygonBounds(outer);
  const rounding: number = ringPairRounding(subject, host);
  const slack: number = 3 * rounding;
  if (subject.min.x < host.min.x - slack || subject.max.x > host.max.x + slack ||
      subject.min.y < host.min.y - slack || subject.max.y > host.max.y + slack) return false;
  if (inner.length === 1) return placeInRing(inner[0]!, outer, rounding) >= 0;

  // The same vertical intervals serve horizontal rays and segment boxes.
  observe?.onBuild?.();
  const edges = outer.map((from, i) => {
    const to: IAutoMovieVector2 = outer[(i + 1) % outer.length]!;
    const ax: number = from.x;
    const ay: number = from.y;
    const bx: number = to.x;
    const by: number = to.y;
    return {
      from, to, left: Math.min(ax, bx), right: Math.max(ax, bx),
      low: Math.min(ay, by), high: Math.max(ay, by),
    };
  }).sort((a, b) => a.low - b.low);
  const highest: Float64Array = new Float64Array(edges.length);
  indexEdges(0, edges.length);
  function indexEdges(lo: number, hi: number): number {
    if (lo >= hi) return -Infinity;
    const mid: number = Math.floor((lo + hi) / 2);
    const high: number = Math.max(edges[mid]!.high, indexEdges(lo, mid), indexEdges(mid + 1, hi));
    highest[mid] = high;
    return high;
  }
  function visit(
    low: number, high: number, left: number, right: number,
    stop: (from: IAutoMovieVector2, to: IAutoMovieVector2) => boolean,
  ): boolean {
    return range(0, edges.length);
    function range(lo: number, hi: number): boolean {
      if (lo >= hi || edges[lo]!.low > high) return false;
      const mid: number = Math.floor((lo + hi) / 2);
      observe?.onVisit?.();
      if (highest[mid]! < low) return false;
      const edge = edges[mid]!;
      if (edge.low <= high && edge.high >= low && edge.left <= right && edge.right >= left) {
        observe?.onEdgeTest?.();
        if (stop(edge.from, edge.to)) return true;
      }
      return range(lo, mid) || range(mid + 1, hi);
    }
  }
  function contains({ x, y }: IAutoMovieVector2): boolean {
    let inside: boolean = false;
    const on: boolean = visit(y - slack, y + slack, x - slack, Infinity, (from, to) => {
      const hit: number = classifyRayEdge(from.x, from.y, to.x, to.y, x, y, rounding);
      if (hit === 1) inside = !inside;
      return hit === 0;
    });
    return on || inside;
  }
  for (const point of inner) if (!contains(point)) return false;

  for (let i: number = 0; i < inner.length; ++i) {
    const from: IAutoMovieVector2 = inner[i]!;
    const to: IAutoMovieVector2 = inner[(i + 1) % inner.length]!;
    const axis: "x" | "y" = Math.abs(to.x - from.x) >= Math.abs(to.y - from.y) ? "x" : "y";
    const start: number = Math.min(from[axis], to[axis]);
    const end: number = Math.max(from[axis], to[axis]);
    if (start === end) continue;
    const contacts: number[] = [];
    if (visit(
      Math.min(from.y, to.y) - slack, Math.max(from.y, to.y) + slack,
      Math.min(from.x, to.x) - slack, Math.max(from.x, to.x) + slack,
      (a, b) => {
        const meeting = segmentsMeet(from, to, a, b, rounding);
        if (meeting === "cross") return true;
        if (meeting === "touch") {
          if (!contacts.length) contacts.push(start, end);
          const at: number = a[axis];
          if (at > start && at < end && pointOnSegment(a, from, to, rounding)) contacts.push(at);
        }
        return false;
      },
    )) return false;
    // Without boundary contact both endpoints lie in the same open region.
    // Otherwise order the contacts by coordinate, not rounded parameter.
    contacts.sort((a, b) => a - b);
    for (let j: number = 1; j < contacts.length; ++j) {
      const a: number = contacts[j - 1]!;
      const b: number = contacts[j]!;
      if (a !== b && !contains(contactMidpoint(from, to, axis, a, b))) return false;
    }
  }
  return true;
}
