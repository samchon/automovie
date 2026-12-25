import type { AutoMovieVector3Tuple } from "@automovie/interface";

import type { IHumanHairGroup } from "./IHumanHairGroup";
import type { IHumanHairLocks } from "./IHumanHairLocks";
import type { IHumanHairStrands } from "./IHumanHairStrands";

/**
 * Group the hairs of a cut that lie together all along their way.
 *
 * A hair is described by 13 places at equal steps of its length, three bends, its
 * length and five of its own stations. The group with the greatest error is split in
 * two toward its farthest hair until the count is reached, and then every hair may
 * change to a nearer leader. The lock a hair was hung in is a hint worth 3 mm. No group
 * crosses a part, the middle of the head, the front and the back of a shoulder or a tie.
 *
 * The leader is a hair and not a mean, because a mean of curls is straight.
 *
 * @reference [Humanoit](https://github.com/azakhary/humanoit): the whole of its lock
 *   clustering but the levels that only its motion reads
 *
 * @param strands Hair of the cut.
 * @param locks Locks it was hung in.
 * @param hairs Hairs to group.
 * @param centre Middle of the head, figure metres.
 * @param count Groups to make, at most, unless more hairs must stay apart.
 */
export function groupHumanHair(
  strands: IHumanHairStrands,
  locks: IHumanHairLocks,
  hairs: readonly number[],
  centre: AutoMovieVector3Tuple,
  count: number,
): IHumanHairGroup[] {
  const rows: Map<number, Float64Array> = new Map();
  const seams: Map<string, number[]> = new Map();
  for (const hair of hairs) {
    const row: Float64Array = describe(strands, hair);
    rows.set(hair, row);
    const tied: number = locks.tied[hair]!;
    const aside: number = (tied === 1 ? [0, 1, 2] : [1, 2, 3, 4])
      .reduce((sum: number, place: number): number => sum + row[3 * place + 2]! - centre[2], 0);
    const seam: string = [
      locks.sides[hair], tied, aside < 0 ? 1 : 0, routeOf(strands, hair, centre),
    ].join();
    const members: number[] | undefined = seams.get(seam);
    if (members === undefined) seams.set(seam, [hair]);
    else members.push(hair);
  }
  const nodes: INode[] = [...seams].map(([seam, members]): INode => analyse(members, seam));
  while (nodes.length < count) {
    let worst: number = 0;
    nodes.forEach(({ score }: INode, i: number): void => {
      if (score > nodes[worst]!.score) worst = i;
    });
    if (nodes.length === 0 || nodes[worst]!.score === 0) break;
    const halves: readonly [INode, INode] | null = split(nodes[worst]!);
    if (halves === null) nodes[worst] = { ...nodes[worst]!, score: 0 };
    else {
      nodes[worst] = halves[0];
      nodes.push(halves[1]);
    }
  }
  return refine();

  function analyse(members: readonly number[], seam: string): INode {
    const mean: Float64Array = new Float64Array(rows.get(members[0]!)!.length);
    for (const hair of members)
      rows.get(hair)!.forEach((value: number, i: number): void => { mean[i]! += value / members.length; });
    let near: number = Infinity;
    let far: number = -1;
    let error: number = 0;
    let leader: number = members[0]!;
    let pole: number = members[0]!;
    for (const hair of members) {
      const distance: number = measure(rows.get(hair)!, mean);
      if (distance < near) { near = distance; leader = hair; }
      if (distance > far) { far = distance; pole = hair; }
      error += distance;
    }
    return {
      members, seam, leader, pole, mean, score: members.length === 1 ? 0 : error + 4 * far + 0.00025 * members.length,
    };
  }

  /** Bisect toward the farthest hair, then between the two means. */
  function split(node: INode): readonly [INode, INode] | null {
    let halves: readonly [INode, INode] | null = null;
    let a: Float64Array = rows.get(node.pole)!;
    let b: Float64Array = node.mean;
    for (let pass: number = 0; pass < 2; ++pass) {
      const normal: Float64Array = a.map((value: number, i: number): number => value - b[i]!);
      let threshold: number = 0;
      for (let i: number = 0; i < normal.length; ++i)
        threshold += normal[i]! * (pass === 0 ? b[i]! : (a[i]! + b[i]!) / 2);
      const first: number = locks.of[halves?.[0].leader ?? node.pole]!;
      const second: number = locks.of[halves?.[1].leader ?? node.leader]!;
      const left: number[] = [];
      const right: number[] = [];
      for (const hair of node.members) {
        const row: Float64Array = rows.get(hair)!;
        let place: number = 0;
        for (let i: number = 0; i < row.length; ++i) place += row[i]! * normal[i]!;
        if (first !== second) {
          if (locks.of[hair] === first) place += 0.0001;
          if (locks.of[hair] === second) place -= 0.0001;
        }
        (place > threshold ? left : right).push(hair);
      }
      if (left.length === 0 || right.length === 0) break;
      halves = [analyse(left, node.seam), analyse(right, node.seam)];
      a = halves[0].mean;
      b = halves[1].mean;
    }
    return halves;
  }

  /** Let every hair but the leaders change to a nearer leader of the same seam. */
  function refine(): IHumanHairGroup[] {
    const next: number[][] = nodes.map((): number[] => []);
    const leaders: readonly Float64Array[] = nodes.map(({ leader }: INode): Float64Array => rows.get(leader)!);
    nodes.forEach((node: INode, i: number): void => {
      const near: { readonly at: number; readonly distance: number }[] = nodes
        .flatMap((other: INode, j: number): { at: number; distance: number }[] =>
          i === j || other.seam !== node.seam ? [] : [{ at: j, distance: measure(leaders[i]!, leaders[j]!) }])
        .sort((p, q): number => p.distance - q.distance)
        .slice(0, 12);
      const cost = (hair: number, to: number): number =>
        measure(rows.get(hair)!, leaders[to]!) + (locks.of[nodes[to]!.leader] === locks.of[hair] ? 0 : 0.0002);
      for (const hair of node.members) {
        let best: number = i;
        if (hair !== node.leader) {
          let score: number = cost(hair, i);
          const limit: number = 4 * score;
          for (const { at, distance } of near) {
            if (distance > limit) break;
            const other: number = cost(hair, at);
            if (other < score) { best = at; score = other; }
          }
        }
        next[best]!.push(hair);
      }
    });
    return next.map((members: number[], i: number): IHumanHairGroup => {
      const { leader }: INode = analyse(members.sort((p: number, q: number): number => p - q), nodes[i]!.seam);
      return { members, leader };
    });
  }
}

/** One group while it can still be split. */
interface INode extends IHumanHairGroup {
  /** What no group may cross, the same for all its hairs. */
  readonly seam: string;

  /** The member farthest from the mean. */
  readonly pole: number;
  readonly mean: Float64Array;
  readonly score: number;
}

/**
 * Way of a hair past the shoulder: zero for none, one behind and two before it. The
 * approach decides, for a tip can curl back across the body.
 */
function routeOf({ positions, points }: IHumanHairStrands, hair: number, centre: AutoMovieVector3Tuple): number {
  for (let k: number = 1; k < points; ++k) {
    const at: number = 3 * (points * hair + k);
    const ahead: number = positions[at]! - centre[0] + 0.01;
    if (positions[at + 1]! - centre[1] < -0.08 && Math.abs(ahead) > 0.012) return ahead < 0 ? 1 : 2;
  }
  return 0;
}

/** Thirteen places, three bends, the length and five stations of one hair, metres. */
function describe({ positions, points }: IHumanHairStrands, hair: number): Float64Array {
  const row: Float64Array = new Float64Array(PLACES + 9 + 1 + 15);
  const start: number = 3 * points * hair;
  const arc: Float64Array = new Float64Array(points);
  for (let k: number = 1; k < points; ++k) {
    const at: number = start + 3 * k;
    arc[k] = arc[k - 1]! + Math.hypot(
      positions[at]! - positions[at - 3]!, positions[at + 1]! - positions[at - 2]!, positions[at + 2]! - positions[at - 1]!,
    );
  }
  const length: number = arc[points - 1]!;
  let k: number = 1;
  for (let j: number = 0; j <= SPANS; ++j) {
    const s: number = length * j / SPANS;
    while (k < points - 1 && arc[k]! < s) ++k;
    const t: number = (s - arc[k - 1]!) / (arc[k]! - arc[k - 1]! || 1);
    for (let axis: number = 0; axis < 3; ++axis) {
      const from: number = positions[start + 3 * (k - 1) + axis]!;
      row[3 * j + axis] = from + t * (positions[start + 3 * k + axis]! - from);
    }
  }
  for (let j: number = 0; j < 3; ++j)
    for (let axis: number = 0; axis < 3; ++axis) {
      const at: number = 3 * (5 + 3 * j) + axis;
      row[PLACES + 3 * j + axis] = 0.65 * (row[at - 3]! - 2 * row[at]! + row[at + 3]!);
    }
  row[PLACES + 9] = 0.45 * length;
  // The source's hairs have 24 stations, of which these are the 4th, 8th and so on.
  for (let j: number = 0; j < 5; ++j) {
    const station: number = Math.round((4 * j + 4) / 23 * (points - 1));
    for (let axis: number = 0; axis < 3; ++axis)
      row[PLACES + 10 + 3 * j + axis] = 1.5 * positions[start + 3 * station + axis]!;
  }
  return row;
}

function measure(a: Float64Array, b: Float64Array): number {
  let sum: number = 0;
  for (let i: number = 0; i < a.length; ++i) sum += (a[i]! - b[i]!) ** 2;
  return sum;
}

/** Steps of equal length along a hair. */
const SPANS: number = 12;
const PLACES: number = 3 * (SPANS + 1);
