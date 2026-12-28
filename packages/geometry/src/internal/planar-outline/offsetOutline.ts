import type { IAutoMovieVector2 } from "@automovie/interface";

import { hypotBinary64 } from "../binary64/binary64Operations";
import { weldDistance } from "../mesh-topology/weldDistance";

/**
 * Move every edge of an outline to its left by one distance, and join neighbours
 * where their lines meet.
 *
 * Left is counter-clockwise from the direction of travel, so a counter-clockwise
 * ring shrinks. An edge that shrinks to nothing on the way leaves the outline and
 * its neighbours meet, so a rounded corner tighter than the distance comes out
 * sharp. An open run keeps its first and its last edge and ends square to them.
 *
 * Returns null where the ring closes up, or where an open run's end edge shrinks
 * to nothing. Two far parts of an outline may still cross, which the caller's
 * check of the resulting region finds.
 *
 * The removals are the edge events of the straight skeleton.
 */
export function offsetOutline(
  points: readonly IAutoMovieVector2[], distance: number, open: boolean,
): IAutoMovieVector2[] | null {
  const edges: IEdge[] = [];
  for (let i: number = 0; i < points.length; ++i) {
    if (open && i === points.length - 1) break;
    const at: IAutoMovieVector2 = points[i]!;
    const to: IAutoMovieVector2 = points[(i + 1) % points.length]!;
    const atX: number = at.x;
    const atY: number = at.y;
    const toX: number = to.x;
    const toY: number = to.y;
    const dx: number = toX - atX;
    const dy: number = toY - atY;
    const length: number = hypotBinary64(dx, dy);
    if (length > 0)
      edges.push({
        at,
        to,
        atX,
        atY,
        toX,
        toY,
        alongX: dx / length,
        alongY: dy / length,
      });
  }
  const n: number = edges.length;
  const minAlive: number = open ? 0 : 2;
  if (n <= minAlive) return null;

  // Doubly-linked list of live edges; only the two neighbours of a removed edge recompute corners and vanish times.
  const prev: Int32Array = new Int32Array(n);
  const next: Int32Array = new Int32Array(n);
  const alive: Uint8Array = new Uint8Array(n).fill(1);
  const version: Int32Array = new Int32Array(n);
  // startCorner[i] is the corner at the start of edge i; endCorner is the final cap corner for open runs.
  const startCorner: (ICorner | null)[] = new Array<ICorner | null>(n);
  const endCorner: ICorner | null = open
    ? { fromX: points[points.length - 1]!.x, fromY: points[points.length - 1]!.y, rateX: -edges[n - 1]!.alongY, rateY: edges[n - 1]!.alongX }
    : null;
  for (let i: number = 0; i < n; ++i) {
    prev[i] = i === 0 ? (open ? -1 : n - 1) : i - 1;
    next[i] = i === n - 1 ? (open ? -1 : 0) : i + 1;
    startCorner[i] =
      open && i === 0
        ? { fromX: points[0]!.x, fromY: points[0]!.y, rateX: -edges[0]!.alongY, rateY: edges[0]!.alongX }
        : meet(edges[prev[i]!]!, edges[i]!);
    if (startCorner[i] === null) return null;
  }

  // Min-heap of vanishing edge events ordered by (time, -edgeIndex) so ties match last-edge-wins semantics.
  const heapEdge: number[] = [];
  const heapTime: number[] = [];
  const heapVer: number[] = [];
  const less = (a: number, b: number): boolean => {
    const timeA: number = heapTime[a]!;
    const timeB: number = heapTime[b]!;
    return timeA < timeB || (timeA === timeB && heapEdge[a]! > heapEdge[b]!);
  };
  const swap = (a: number, b: number): void => {
    const te: number = heapEdge[a]!;
    heapEdge[a] = heapEdge[b]!;
    heapEdge[b] = te;
    const tt: number = heapTime[a]!;
    heapTime[a] = heapTime[b]!;
    heapTime[b] = tt;
    const tv: number = heapVer[a]!;
    heapVer[a] = heapVer[b]!;
    heapVer[b] = tv;
  };
  const pushEvent = (edgeIdx: number, time: number, ver: number): void => {
    let idx: number = heapEdge.length;
    heapEdge.push(edgeIdx);
    heapTime.push(time);
    heapVer.push(ver);
    while (idx > 0) {
      const parent: number = (idx - 1) >> 1;
      if (!less(idx, parent)) break;
      swap(idx, parent);
      idx = parent;
    }
  };
  const popEvent = (): { readonly edge: number; readonly time: number; readonly ver: number } => {
    const edge: number = heapEdge[0]!;
    const time: number = heapTime[0]!;
    const ver: number = heapVer[0]!;
    const last: number = heapEdge.length - 1;
    if (last > 0) {
      heapEdge[0] = heapEdge[last]!;
      heapTime[0] = heapTime[last]!;
      heapVer[0] = heapVer[last]!;
    }
    heapEdge.pop();
    heapTime.pop();
    heapVer.pop();
    let idx: number = 0;
    const len: number = heapEdge.length;
    while (true) {
      let best: number = idx;
      const leftIdx: number = 2 * idx + 1;
      const rightIdx: number = leftIdx + 1;
      if (leftIdx < len && less(leftIdx, best)) best = leftIdx;
      if (rightIdx < len && less(rightIdx, best)) best = rightIdx;
      if (best === idx) break;
      swap(idx, best);
      idx = best;
    }
    return { edge, time, ver };
  };

  const scheduleEdge = (i: number): void => {
    const a: ICorner = startCorner[i]!;
    const nxt: number = next[i]!;
    const b: ICorner = nxt >= 0 ? startCorner[nxt]! : endCorner!;
    const e: IEdge = edges[i]!;
    const length: number =
      (b.fromX - a.fromX) * e.alongX + (b.fromY - a.fromY) * e.alongY;
    const rate: number =
      (b.rateX - a.rateX) * e.alongX + (b.rateY - a.rateY) * e.alongY;
    const ver: number = ++version[i]!;
    if (length + rate * distance > 0) return;
    const time: number = rate < 0 ? -length / rate : 0;
    pushEvent(i, time, ver);
  };

  for (let i: number = 0; i < n; ++i) scheduleEdge(i);

  let aliveCount: number = n;
  let head: number = 0;
  const tail: number = n - 1;

  while (aliveCount > minAlive && heapEdge.length > 0) {
    const ev = popEvent();
    const i: number = ev.edge;
    if (!alive[i] || version[i] !== ev.ver) continue;
    if (ev.time > distance) break;
    if (open && (i === head || i === tail)) return null;
    alive[i] = 0;
    --aliveCount;
    if (aliveCount <= minAlive) return null;
    const p: number = prev[i]!;
    const q: number = next[i]!;
    next[p] = q;
    prev[q] = p;
    if (head === i) head = q;
    // Only the joined corner between edges p and q changes.
    const joined: ICorner | null = meet(edges[p]!, edges[q]!);
    if (joined === null) return null;
    startCorner[q] = joined;
    scheduleEdge(p);
    scheduleEdge(q);
  }

  if (aliveCount <= minAlive) return null;
  const out: IAutoMovieVector2[] = [];
  let cur: number = head;
  for (let k: number = 0; k < aliveCount; ++k) {
    const corner: ICorner = startCorner[cur]!;
    out.push({
      x: corner.fromX + corner.rateX * distance,
      y: corner.fromY + corner.rateY * distance,
    });
    cur = next[cur]!;
  }
  if (open && endCorner !== null) {
    out.push({
      x: endCorner.fromX + endCorner.rateX * distance,
      y: endCorner.fromY + endCorner.rateY * distance,
    });
  }
  return out;
}

/** A straight edge of an outline: its two ends and its direction. */
interface IEdge {
  readonly at: IAutoMovieVector2;
  readonly to: IAutoMovieVector2;
  readonly atX: number;
  readonly atY: number;
  readonly toX: number;
  readonly toY: number;
  readonly alongX: number;
  readonly alongY: number;
}

/** Where an edge's end lies at offset zero, and how it moves per metre of offset. */
interface ICorner {
  readonly fromX: number;
  readonly fromY: number;
  readonly rateX: number;
  readonly rateY: number;
}

/** Where two edges' lines meet at every offset, or null where they run against each other. */
function meet(before: IEdge, after: IEdge): ICorner | null {
  const cosine: number =
    before.alongX * after.alongX + before.alongY * after.alongY;
  const sine: number =
    before.alongX * after.alongY - before.alongY * after.alongX;
  if (1 + cosine <= weldDistance(1)) return null;
  // The tangent of half the turn, by which the corner falls behind the edge's own shift.
  const lean: number = sine / (1 + cosine);
  const rateX: number = -before.alongY - lean * before.alongX;
  const rateY: number = before.alongX - lean * before.alongY;
  // Neighbours from the start share a corner, and edges in one line meet anywhere on it.
  const wide: number = after.toX - after.atX;
  const high: number = after.toY - after.atY;
  const reach: number = Math.max(
    Math.abs(before.atX),
    Math.abs(before.atY),
    Math.abs(before.toX),
    Math.abs(before.toY),
    Math.abs(after.atX),
    Math.abs(after.atY),
    Math.abs(after.toX),
    Math.abs(after.toY),
  );
  if (
    before.to === after.at ||
    Math.abs(sine) * Math.sqrt(wide * wide + high * high) <= weldDistance(reach)
  )
    return { fromX: after.atX, fromY: after.atY, rateX, rateY };
  const gapX: number = after.atX - before.atX;
  const gapY: number = after.atY - before.atY;
  const run: number = (gapX * after.alongY - gapY * after.alongX) / sine;
  return {
    fromX: before.atX + run * before.alongX,
    fromY: before.atY + run * before.alongY,
    rateX,
    rateY,
  };
}
