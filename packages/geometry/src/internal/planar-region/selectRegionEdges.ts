import {
  addMotionKeyFractions,
  compareMotionKeyFractions,
  scaleMotionKeyFraction,
} from "../exact-polynomials/motionKeyFraction";
import type { IRegionEdge } from "./IRegionEdge";
import type { IRegionPoint } from "./IRegionPoint";
import { regionPoint } from "./regionPoint";
import { regionTurn } from "./regionTurn";

/**
 * Keep the split edges that bound the wanted part, with that part on the left.
 *
 * A ray from the middle of an edge counts the boundaries that each region has
 * beyond it, which says whether the region covers the side that the ray leaves
 * to. A region that the edge itself bounds covers only one of the two sides.
 */
export function selectRegionEdges(
  edges: readonly IRegionEdge[],
  regions: number,
  covered: (inside: readonly boolean[]) => boolean,
): IRegionEdge[] {
  const groups: Map<string, IRegionEdge[]> = new Map();
  for (const edge of edges) {
    const { from, to } = edge;
    const key: string =
      from.key < to.key ? `${from.key} ${to.key}` : `${to.key} ${from.key}`;
    const group: IRegionEdge[] | undefined = groups.get(key);
    if (group === undefined) groups.set(key, [edge]);
    else group.push(edge);
  }
  const kept: IRegionEdge[] = [];
  for (const group of groups.values()) {
    const { from, to } = group[0]!;
    const middle: IRegionPoint = regionPoint(
      scaleMotionKeyFraction(addMotionKeyFractions(from.x, to.x), 1n, 2n),
      scaleMotionKeyFraction(addMotionKeyFractions(from.y, to.y), 1n, 2n),
    );
    // The ray runs towards positive x, or towards positive y from a level edge.
    const level: boolean = compareMotionKeyFractions(from.y, to.y) === 0;
    const across: "x" | "y" = level ? "x" : "y";
    const near: boolean[] = new Array<boolean>(regions).fill(false);
    for (const edge of edges) {
      const above: boolean =
        compareMotionKeyFractions(edge.from[across], middle[across]) > 0;
      if (
        above ===
        compareMotionKeyFractions(edge.to[across], middle[across]) > 0
      )
        continue;
      // An edge that rises across the ray has the start of the ray on its left.
      const turn: number = regionTurn(edge.from, edge.to, middle);
      if (turn !== 0 && turn > 0 === (above === level))
        near[edge.region] = !near[edge.region];
    }
    const far: boolean[] = near.slice();
    for (const edge of group) far[edge.region] = !far[edge.region];
    const nearSide: boolean = covered(near);
    if (nearSide === covered(far)) continue;
    // The near side is on the left of an edge that falls in y, or that runs
    // towards positive x when the ray leaves upwards.
    const nearLeft: boolean = level
      ? compareMotionKeyFractions(to.x, from.x) > 0
      : compareMotionKeyFractions(to.y, from.y) < 0;
    kept.push(
      nearLeft === nearSide
        ? { from, to, region: 0 }
        : { from: to, to: from, region: 0 },
    );
  }
  return kept;
}
