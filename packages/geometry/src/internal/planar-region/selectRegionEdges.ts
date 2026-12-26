import {
  addMotionKeyFractions,
  scaleMotionKeyFraction,
} from "../exact-polynomials/motionKeyFraction";
import type { IRegionEdge } from "./IRegionEdge";
import type { IRegionPlace } from "./IRegionPlace";
import { compareRegionPlaces } from "./compareRegionPlaces";
import { regionPlace } from "./regionPlace";
import { regionTurn } from "./regionTurn";

/**
 * Keep the split edges that bound the wanted part, with that part on the left.
 *
 * A ray from the middle of an edge adds up the boundaries beyond it, one for
 * each that runs counter-clockwise around the start of the ray and minus one for
 * each that runs clockwise. That is how often each region winds around the side
 * that the ray leaves to. The edge itself is the difference to the other side.
 */
export function selectRegionEdges(
  edges: readonly IRegionEdge[],
  regions: number,
  covered: (windings: readonly number[]) => boolean,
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
    const middle: IRegionPlace = regionPlace(
      scaleMotionKeyFraction(addMotionKeyFractions(from.x, to.x), 1n, 2n),
      scaleMotionKeyFraction(addMotionKeyFractions(from.y, to.y), 1n, 2n),
    );
    // The ray runs towards positive x, or towards positive y from a level edge.
    const level: boolean = compareRegionPlaces(from, to, "y") === 0;
    const across: "x" | "y" = level ? "x" : "y";
    const isAbove = (point: IRegionPlace): boolean =>
      compareRegionPlaces(point, middle, across) > 0;
    const near: number[] = new Array<number>(regions).fill(0);
    for (const edge of edges) {
      // The ray starts on the edges of the group, which count below.
      if (group.includes(edge)) continue;
      const above: boolean = isAbove(edge.from);
      if (above === isAbove(edge.to)) continue;
      // An edge that rises across the ray has the start of the ray on its left.
      const turn: number = regionTurn(edge.from, edge.to, middle);
      if (turn !== 0 && turn > 0 === (above === level))
        near[edge.region]! += above === level ? 1 : -1;
    }
    const far: number[] = near.slice();
    for (const edge of group)
      far[edge.region]! += isAbove(edge.from) === level ? 1 : -1;
    const nearSide: boolean = covered(near);
    if (nearSide === covered(far)) continue;
    // The near side is on the left of an edge that falls in y, or that runs
    // towards positive x when the ray leaves upwards.
    const nearLeft: boolean = level
      ? compareRegionPlaces(to, from, "x") > 0
      : compareRegionPlaces(to, from, "y") < 0;
    kept.push(
      nearLeft === nearSide
        ? { from, to, region: 0 }
        : { from: to, to: from, region: 0 },
    );
  }
  return kept;
}
