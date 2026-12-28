import {
  addMotionKeyFractions,
  roundMotionKeyFraction,
  scaleMotionKeyFraction,
} from "../exact-polynomials/motionKeyFraction";
import type { IRegionEdge } from "./IRegionEdge";
import type { IRegionPlace } from "./IRegionPlace";
import type { IRegionPoint } from "./IRegionPoint";
import { compareRegionPlaces } from "./compareRegionPlaces";
import { regionPlace } from "./regionPlace";
import { regionTurn } from "./regionTurn";

interface IPreparedEdge {
  readonly edge: IRegionEdge;
  readonly from: IRegionPoint;
  readonly to: IRegionPoint;
  readonly groupId: number;
  readonly region: number;
  readonly yLo: IRegionPoint;
  readonly yHi: IRegionPoint;
  readonly xLo: IRegionPoint;
  readonly xHi: IRegionPoint;
  readonly fxMax: number;
  readonly fyMax: number;
  readonly ySpans: boolean;
  readonly xSpans: boolean;
}

interface IPreparedGroup {
  readonly id: number;
  readonly from: IRegionPoint;
  readonly to: IRegionPoint;
  readonly middle: IRegionPlace;
  readonly middleFx: number;
  readonly middleFy: number;
  readonly level: boolean;
  readonly members: IRegionEdge[];
}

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
  const groupByKey: Map<string, IPreparedGroup> = new Map();
  const preparedEdges: IPreparedEdge[] = new Array<IPreparedEdge>(edges.length);
  const groups: IPreparedGroup[] = [];

  for (let i: number = 0; i < edges.length; ++i) {
    const edge: IRegionEdge = edges[i]!;
    const from: IRegionPoint = edge.from;
    const to: IRegionPoint = edge.to;
    const key: string =
      from.key < to.key ? `${from.key} ${to.key}` : `${to.key} ${from.key}`;
    let group: IPreparedGroup | undefined = groupByKey.get(key);
    if (group === undefined) {
      const middle: IRegionPlace = regionPlace(
        scaleMotionKeyFraction(addMotionKeyFractions(from.x, to.x), 1n, 2n),
        scaleMotionKeyFraction(addMotionKeyFractions(from.y, to.y), 1n, 2n),
      );
      group = {
        id: groups.length,
        from,
        to,
        middle,
        middleFx: roundMotionKeyFraction(middle.x),
        middleFy: roundMotionKeyFraction(middle.y),
        level: compareRegionPlaces(from, to, "y") === 0,
        members: [edge],
      };
      groupByKey.set(key, group);
      groups.push(group);
    } else {
      group.members.push(edge);
    }

    const cmpY: number = compareRegionPlaces(from, to, "y");
    const cmpX: number = compareRegionPlaces(from, to, "x");
    const fx0: number = roundMotionKeyFraction(from.x);
    const fx1: number = roundMotionKeyFraction(to.x);
    const fy0: number = roundMotionKeyFraction(from.y);
    const fy1: number = roundMotionKeyFraction(to.y);
    preparedEdges[i] = {
      edge,
      from,
      to,
      groupId: group.id,
      region: edge.region,
      yLo: cmpY <= 0 ? from : to,
      yHi: cmpY <= 0 ? to : from,
      xLo: cmpX <= 0 ? from : to,
      xHi: cmpX <= 0 ? to : from,
      fxMax: fx0 >= fx1 ? fx0 : fx1,
      fyMax: fy0 >= fy1 ? fy0 : fy1,
      ySpans: cmpY !== 0,
      xSpans: cmpX !== 0,
    };
  }

  const keptByGroup: (IRegionEdge | null)[] = new Array<IRegionEdge | null>(
    groups.length,
  ).fill(null);

  const emitGroup = (
    group: IPreparedGroup,
    near: readonly number[],
  ): void => {
    const far: number[] = near.slice();
    const { from, to, middle, level, members } = group;
    const across: "x" | "y" = level ? "x" : "y";
    for (let m: number = 0; m < members.length; ++m) {
      const member: IRegionEdge = members[m]!;
      const above: boolean = compareRegionPlaces(member.from, middle, across) > 0;
      far[member.region]! += above === level ? 1 : -1;
    }
    const nearSide: boolean = covered(near);
    if (nearSide === covered(far)) return;
    // The near side is on the left of an edge that falls in y, or that runs
    // towards positive x when the ray leaves upwards.
    const nearLeft: boolean = level
      ? compareRegionPlaces(to, from, "x") > 0
      : compareRegionPlaces(to, from, "y") < 0;
    keptByGroup[group.id] =
      nearLeft === nearSide
        ? { from, to, region: 0 }
        : { from: to, to: from, region: 0 };
  };

  // Sweep non-horizontal groups along exact middle.y so only edges straddling middle.y are tested.
  const tiltedGroups: IPreparedGroup[] = [];
  const levelGroups: IPreparedGroup[] = [];
  for (let g: number = 0; g < groups.length; ++g) {
    const group: IPreparedGroup = groups[g]!;
    if (group.level) levelGroups.push(group);
    else tiltedGroups.push(group);
  }

  if (tiltedGroups.length > 0) {
    const yEdges: IPreparedEdge[] = preparedEdges.filter((e) => e.ySpans);
    yEdges.sort((a, b) => compareRegionPlaces(a.yLo, b.yLo, "y"));
    tiltedGroups.sort((a, b) => compareRegionPlaces(a.middle, b.middle, "y"));
    const active: IPreparedEdge[] = [];
    let cursor: number = 0;
    const near: number[] = new Array<number>(regions);
    for (let g: number = 0; g < tiltedGroups.length; ++g) {
      const group: IPreparedGroup = tiltedGroups[g]!;
      const middle: IRegionPlace = group.middle;
      while (
        cursor < yEdges.length &&
        compareRegionPlaces(yEdges[cursor]!.yLo, middle, "y") <= 0
      ) {
        const cand: IPreparedEdge = yEdges[cursor++]!;
        if (compareRegionPlaces(cand.yHi, middle, "y") > 0) active.push(cand);
      }
      // Drop edges whose upper y no longer exceeds middle.y (monotone in middle.y).
      let write: number = 0;
      for (let a: number = 0; a < active.length; ++a) {
        const e: IPreparedEdge = active[a]!;
        if (compareRegionPlaces(e.yHi, middle, "y") > 0) active[write++] = e;
      }
      active.length = write;

      near.fill(0);
      const minXBound: number =
        group.middleFx - 1e-11 * Math.max(1, Math.abs(group.middleFx));
      for (let a: number = 0; a < active.length; ++a) {
        const e: IPreparedEdge = active[a]!;
        if (e.groupId === group.id) continue;
        // Conservative float reject: an edge strictly left of middle.x cannot cross the +x ray.
        if (e.fxMax < minXBound) continue;
        const above: boolean = compareRegionPlaces(e.from, middle, "y") > 0;
        const turn: number = regionTurn(e.from, e.to, middle);
        if (turn !== 0 && turn > 0 === !above)
          near[e.region]! += above ? -1 : 1;
      }
      emitGroup(group, near);
    }
  }

  // Sweep horizontal groups along exact middle.x so only edges straddling middle.x are tested.
  if (levelGroups.length > 0) {
    const xEdges: IPreparedEdge[] = preparedEdges.filter((e) => e.xSpans);
    xEdges.sort((a, b) => compareRegionPlaces(a.xLo, b.xLo, "x"));
    levelGroups.sort((a, b) => compareRegionPlaces(a.middle, b.middle, "x"));
    const active: IPreparedEdge[] = [];
    let cursor: number = 0;
    const near: number[] = new Array<number>(regions);
    for (let g: number = 0; g < levelGroups.length; ++g) {
      const group: IPreparedGroup = levelGroups[g]!;
      const middle: IRegionPlace = group.middle;
      while (
        cursor < xEdges.length &&
        compareRegionPlaces(xEdges[cursor]!.xLo, middle, "x") <= 0
      ) {
        const cand: IPreparedEdge = xEdges[cursor++]!;
        if (compareRegionPlaces(cand.xHi, middle, "x") > 0) active.push(cand);
      }
      let write: number = 0;
      for (let a: number = 0; a < active.length; ++a) {
        const e: IPreparedEdge = active[a]!;
        if (compareRegionPlaces(e.xHi, middle, "x") > 0) active[write++] = e;
      }
      active.length = write;

      near.fill(0);
      const minYBound: number =
        group.middleFy - 1e-11 * Math.max(1, Math.abs(group.middleFy));
      for (let a: number = 0; a < active.length; ++a) {
        const e: IPreparedEdge = active[a]!;
        if (e.groupId === group.id) continue;
        // Conservative float reject: an edge strictly below middle.y cannot cross the +y ray.
        if (e.fyMax < minYBound) continue;
        const above: boolean = compareRegionPlaces(e.from, middle, "x") > 0;
        const turn: number = regionTurn(e.from, e.to, middle);
        if (turn !== 0 && turn > 0 === above)
          near[e.region]! += above ? 1 : -1;
      }
      emitGroup(group, near);
    }
  }

  const kept: IRegionEdge[] = [];
  for (let g: number = 0; g < keptByGroup.length; ++g) {
    const edge: IRegionEdge | null = keptByGroup[g]!;
    if (edge !== null) kept.push(edge);
  }
  return kept;
}
