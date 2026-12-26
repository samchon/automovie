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
  const cuts: Map<string, IRegionPoint>[] = edges.map(
    ({ from, to }: IRegionEdge): Map<string, IRegionPoint> =>
      new Map([
        [from.key, from],
        [to.key, to],
      ]),
  );
  // Edges whose boxes lie apart share nothing. Rounding keeps the order of
  // coordinates, so boxes that meet still do when they are rounded.
  const boxes = edges.map(({ from, to }) => ({
    left: Math.min(from.near.x, to.near.x),
    right: Math.max(from.near.x, to.near.x),
    low: Math.min(from.near.y, to.near.y),
    high: Math.max(from.near.y, to.near.y),
  }));
  const order: number[] = [...edges.keys()].sort(
    (i, j) => boxes[i]!.left - boxes[j]!.left,
  );
  for (const [rank, i] of order.entries())
    for (let next: number = rank + 1; next < order.length; ++next) {
      const j: number = order[next]!;
      const [one, other] = [boxes[i]!, boxes[j]!];
      if (other.left > one.right) break;
      if (other.low > one.high || other.high < one.low) continue;
      const a: IRegionEdge = edges[i]!;
      const b: IRegionEdge = edges[j]!;
      const sides: readonly number[] = [
        regionTurn(b.from, b.to, a.from),
        regionTurn(b.from, b.to, a.to),
        regionTurn(a.from, a.to, b.from),
        regionTurn(a.from, a.to, b.to),
      ];
      if (sides[0]! * sides[1]! > 0 || sides[2]! * sides[3]! > 0) continue;
      const touching: IRegionPoint[] = [];
      if (sides[0] === 0 && within(b, a.from)) touching.push(a.from);
      if (sides[1] === 0 && within(b, a.to)) touching.push(a.to);
      if (sides[2] === 0 && within(a, b.from)) touching.push(b.from);
      if (sides[3] === 0 && within(a, b.to)) touching.push(b.to);
      if (sides.every((side: number): boolean => side !== 0))
        touching.push(crossing(a, b));
      for (const point of touching) {
        cuts[i]!.set(point.key, point);
        cuts[j]!.set(point.key, point);
      }
    }
  return edges.flatMap((edge: IRegionEdge, index: number): IRegionEdge[] => {
    if (cuts[index]!.size === 2) return [edge];
    const axis: "x" | "y" =
      compareRegionPlaces(edge.from, edge.to, "x") === 0 ? "y" : "x";
    const sign: number = compareRegionPlaces(edge.to, edge.from, axis);
    const points: IRegionPoint[] = [...cuts[index]!.values()].sort(
      (a: IRegionPoint, b: IRegionPoint): number =>
        sign * compareRegionPlaces(a, b, axis),
    );
    return points
      .slice(1)
      .map(
        (to: IRegionPoint, at: number): IRegionEdge => ({
          from: points[at]!,
          to,
          region: edge.region,
        }),
      );
  });
}

/** Whether a point on the line of an edge lies on the edge. */
function within({ from, to }: IRegionEdge, point: IRegionPoint): boolean {
  if (point === from || point === to) return true;
  return (["x", "y"] as const).every(
    (axis: "x" | "y"): boolean =>
      compareRegionPlaces(from, point, axis) *
        compareRegionPlaces(point, to, axis) >=
      0,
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
