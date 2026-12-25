import {
  addMotionKeyFractions,
  compareMotionKeyFractions,
  divideMotionKeyFractions,
  multiplyMotionKeyFractions,
  subtractMotionKeyFractions,
  type IMotionKeyFraction,
} from "../exact-polynomials/motionKeyFraction";
import type { IRegionEdge } from "./IRegionEdge";
import type { IRegionPoint } from "./IRegionPoint";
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
  for (let i: number = 0; i < edges.length; i++)
    for (let j: number = i + 1; j < edges.length; j++) {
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
    const axis: "x" | "y" =
      compareMotionKeyFractions(edge.from.x, edge.to.x) === 0 ? "y" : "x";
    const sign: number = compareMotionKeyFractions(
      edge.to[axis],
      edge.from[axis],
    );
    const points: IRegionPoint[] = [...cuts[index]!.values()].sort(
      (a: IRegionPoint, b: IRegionPoint): number =>
        sign * compareMotionKeyFractions(a[axis], b[axis]),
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
  return (["x", "y"] as const).every(
    (axis: "x" | "y"): boolean =>
      compareMotionKeyFractions(from[axis], point[axis]) *
        compareMotionKeyFractions(point[axis], to[axis]) >=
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
