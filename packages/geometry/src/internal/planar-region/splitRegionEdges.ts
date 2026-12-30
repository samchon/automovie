import {
  addMotionKeyFractions,
  divideMotionKeyFractions,
  multiplyMotionKeyFractions,
  subtractMotionKeyFractions,
  type IMotionKeyFraction,
} from "../exact-polynomials/motionKeyFraction";
import type { IRegionEdge } from "./IRegionEdge";
import type { IRegionPoint } from "./IRegionPoint";
import { compareRegionPlaces } from "./compareRegionPlaces";
import { regionPoint } from "./regionPoint";
import { regionTurn } from "./regionTurn";

/**
 * Split every edge where another edge crosses, touches or overlaps it.
 *
 * Two edges of the result share nothing, an end point or their whole length.
 */
export function splitRegionEdges(
  edges: readonly IRegionEdge[],
): IRegionEdge[] {
  const edgeCount: number = edges.length;
  const cuts: (Map<string, IRegionPoint> | undefined)[] = new Array(edgeCount);
  // Edges whose boxes lie apart share nothing. Rounding keeps the order of
  // coordinates, so boxes that meet still do when they are rounded.
  const lefts: Float64Array = new Float64Array(edgeCount);
  const rights: Float64Array = new Float64Array(edgeCount);
  const lows: Float64Array = new Float64Array(edgeCount);
  const highs: Float64Array = new Float64Array(edgeCount);
  const order: number[] = new Array<number>(edgeCount);
  for (let i: number = 0; i < edgeCount; ++i) {
    const edge: IRegionEdge = edges[i]!;
    const fx: number = edge.from.near.x;
    const fy: number = edge.from.near.y;
    const tx: number = edge.to.near.x;
    const ty: number = edge.to.near.y;
    lefts[i] = fx < tx ? fx : tx;
    rights[i] = fx > tx ? fx : tx;
    lows[i] = fy < ty ? fy : ty;
    highs[i] = fy > ty ? fy : ty;
    order[i] = i;
  }
  order.sort((i: number, j: number): number => lefts[i]! - lefts[j]!);

  const addCut = (edgeIndex: number, point: IRegionPoint): void => {
    const edge: IRegionEdge = edges[edgeIndex]!;
    if (point.key === edge.from.key || point.key === edge.to.key) return;
    let map: Map<string, IRegionPoint> | undefined = cuts[edgeIndex];
    if (map === undefined) {
      map = new Map([
        [edge.from.key, edge.from],
        [edge.to.key, edge.to],
      ]);
      cuts[edgeIndex] = map;
    }
    map.set(point.key, point);
  };

  for (let rank: number = 0; rank < edgeCount; ++rank) {
    const i: number = order[rank]!;
    const rightI: number = rights[i]!;
    const lowI: number = lows[i]!;
    const highI: number = highs[i]!;
    const a: IRegionEdge = edges[i]!;
    const afKey: string = a.from.key;
    const atKey: string = a.to.key;
    for (let next: number = rank + 1; next < edgeCount; ++next) {
      const j: number = order[next]!;
      if (lefts[j]! > rightI) break;
      if (lows[j]! > highI || highs[j]! < lowI) continue;
      const b: IRegionEdge = edges[j]!;
      const bfKey: string = b.from.key;
      const btKey: string = b.to.key;
      const aFromBFrom: boolean = afKey === bfKey;
      const aFromBTo: boolean = afKey === btKey;
      const aToBFrom: boolean = atKey === bfKey;
      const aToBTo: boolean = atKey === btKey;
      if ((aFromBFrom && aToBTo) || (aFromBTo && aToBFrom)) continue;
      if (aFromBFrom || aFromBTo || aToBFrom || aToBTo) {
        const aOther: IRegionPoint = aFromBFrom || aFromBTo ? a.to : a.from;
        const bOther: IRegionPoint = aFromBFrom || aToBFrom ? b.to : b.from;
        if (regionTurn(b.from, b.to, aOther) !== 0) continue;
        if (within(b, aOther)) addCut(j, aOther);
        if (within(a, bOther)) addCut(i, bOther);
        continue;
      }
      const s0: number = regionTurn(b.from, b.to, a.from);
      const s1: number = regionTurn(b.from, b.to, a.to);
      if (s0 * s1 > 0) continue;
      const s2: number = regionTurn(a.from, a.to, b.from);
      const s3: number = regionTurn(a.from, a.to, b.to);
      if (s2 * s3 > 0) continue;
      if (s0 !== 0 && s1 !== 0 && s2 !== 0 && s3 !== 0) {
        const hit: IRegionPoint = crossing(a, b);
        addCut(i, hit);
        addCut(j, hit);
        continue;
      }
      if (s0 === 0 && within(b, a.from)) addCut(j, a.from);
      if (s1 === 0 && within(b, a.to)) addCut(j, a.to);
      if (s2 === 0 && within(a, b.from)) addCut(i, b.from);
      if (s3 === 0 && within(a, b.to)) addCut(i, b.to);
    }
  }
  const out: IRegionEdge[] = [];
  for (let index: number = 0; index < edgeCount; ++index) {
    const edge: IRegionEdge = edges[index]!;
    const cutMap: Map<string, IRegionPoint> | undefined = cuts[index];
    if (cutMap === undefined || cutMap.size === 2) {
      out.push(edge);
      continue;
    }
    const axis: "x" | "y" =
      compareRegionPlaces(edge.from, edge.to, "x") === 0 ? "y" : "x";
    const sign: number = compareRegionPlaces(edge.to, edge.from, axis);
    const points: IRegionPoint[] = [...cutMap.values()].sort(
      (a: IRegionPoint, b: IRegionPoint): number =>
        sign * compareRegionPlaces(a, b, axis),
    );
    for (let at: number = 1; at < points.length; ++at) {
      out.push({
        from: points[at - 1]!,
        to: points[at]!,
        region: edge.region,
      });
    }
  }
  return out;
}

/** Whether a point on the line of an edge lies on the edge. */
function within({ from, to }: IRegionEdge, point: IRegionPoint): boolean {
  if (point === from || point === to) return true;
  return (
    compareRegionPlaces(from, point, "x") *
      compareRegionPlaces(point, to, "x") >=
      0 &&
    compareRegionPlaces(from, point, "y") *
      compareRegionPlaces(point, to, "y") >=
      0
  );
}

/** The exact point where two edges cross. */
function crossing(a: IRegionEdge, b: IRegionEdge): IRegionPoint {
  const cross = (
    ax: IMotionKeyFraction,
    ay: IMotionKeyFraction,
    bx: IMotionKeyFraction,
    by: IMotionKeyFraction,
  ): IMotionKeyFraction =>
    subtractMotionKeyFractions(
      multiplyMotionKeyFractions(ax, by),
      multiplyMotionKeyFractions(ay, bx),
    );
  const x: IMotionKeyFraction = subtractMotionKeyFractions(a.to.x, a.from.x);
  const y: IMotionKeyFraction = subtractMotionKeyFractions(a.to.y, a.from.y);
  const u: IMotionKeyFraction = subtractMotionKeyFractions(b.to.x, b.from.x);
  const v: IMotionKeyFraction = subtractMotionKeyFractions(b.to.y, b.from.y);
  const share: IMotionKeyFraction = divideMotionKeyFractions(
    cross(
      subtractMotionKeyFractions(b.from.x, a.from.x),
      subtractMotionKeyFractions(b.from.y, a.from.y),
      u,
      v,
    ),
    cross(x, y, u, v),
  );
  return regionPoint(
    addMotionKeyFractions(a.from.x, multiplyMotionKeyFractions(x, share)),
    addMotionKeyFractions(a.from.y, multiplyMotionKeyFractions(y, share)),
  );
}
