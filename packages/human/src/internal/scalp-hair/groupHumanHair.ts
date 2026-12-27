import { AutoMovieGeometryMath } from "@automovie/geometry";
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
  const nodes: INode[] = [...seams].map(([seam, members]): INode =>
    analyse(members, seam),
  );
  const heap: number[] = [];
  const better = (a: number, b: number): boolean => {
    const sa: number = nodes[a]!.score;
    const sb: number = nodes[b]!.score;
    return sa > sb || (sa === sb && a < b);
  };
  const pushHeap = (idx: number): void => {
    let i: number = heap.length;
    heap.push(idx);
    while (i > 0) {
      const parent: number = (i - 1) >> 1;
      if (!better(heap[i]!, heap[parent]!)) break;
      const swap: number = heap[parent]!;
      heap[parent] = heap[i]!;
      heap[i] = swap;
      i = parent;
    }
  };
  const popHeap = (): number => {
    const top: number = heap[0]!;
    const last: number = heap.pop()!;
    const n: number = heap.length;
    if (n > 0) {
      heap[0] = last;
      let i: number = 0;
      for (;;) {
        const leftChild: number = 2 * i + 1;
        if (leftChild >= n) break;
        const rightChild: number = leftChild + 1;
        const bestChild: number =
          rightChild < n && better(heap[rightChild]!, heap[leftChild]!)
            ? rightChild
            : leftChild;
        if (!better(heap[bestChild]!, heap[i]!)) break;
        const swap: number = heap[bestChild]!;
        heap[bestChild] = heap[i]!;
        heap[i] = swap;
        i = bestChild;
      }
    }
    return top;
  };
  for (let i: number = 0; i < nodes.length; ++i)
    if (nodes[i]!.score > 0) pushHeap(i);
  while (nodes.length < count && heap.length > 0) {
    const worst: number = popHeap();
    if (nodes[worst]!.score === 0) break;
    const halves: readonly [INode, INode] | null = split(nodes[worst]!);
    if (halves === null) nodes[worst] = { ...nodes[worst]!, score: 0 };
    else {
      nodes[worst] = halves[0];
      if (halves[0].score > 0) pushHeap(worst);
      const rightIndex: number = nodes.length;
      nodes.push(halves[1]);
      if (halves[1].score > 0) pushHeap(rightIndex);
    }
  }
  return refine();

  function analyse(members: readonly number[], seam: string): INode {
    const memberCount: number = members.length;
    const dim: number = rows.get(members[0]!)!.length;
    const mean: Float64Array = new Float64Array(dim);
    for (let m: number = 0; m < memberCount; ++m) {
      const row: Float64Array = rows.get(members[m]!)!;
      for (let i: number = 0; i < dim; ++i) mean[i]! += row[i]! / memberCount;
    }
    let near: number = Infinity;
    let far: number = -1;
    let error: number = 0;
    let leader: number = members[0]!;
    let pole: number = members[0]!;
    for (let m: number = 0; m < memberCount; ++m) {
      const hair: number = members[m]!;
      const distance: number = measure(rows.get(hair)!, mean);
      if (distance < near) {
        near = distance;
        leader = hair;
      }
      if (distance > far) {
        far = distance;
        pole = hair;
      }
      error += distance;
    }
    return {
      members,
      seam,
      leader,
      pole,
      mean,
      score: memberCount === 1 ? 0 : error + 4 * far + 0.00025 * memberCount,
    };
  }

  /** Bisect toward the farthest hair, then between the two means. */
  function split(node: INode): readonly [INode, INode] | null {
    let halves: readonly [INode, INode] | null = null;
    let a: Float64Array = rows.get(node.pole)!;
    let b: Float64Array = node.mean;
    const dim: number = a.length;
    const normal: Float64Array = new Float64Array(dim);
    for (let pass: number = 0; pass < 2; ++pass) {
      let threshold: number = 0;
      for (let i: number = 0; i < dim; ++i) {
        const diff: number = a[i]! - b[i]!;
        normal[i] = diff;
        threshold += diff * (pass === 0 ? b[i]! : (a[i]! + b[i]!) / 2);
      }
      const first: number = locks.of[halves?.[0].leader ?? node.pole]!;
      const second: number = locks.of[halves?.[1].leader ?? node.leader]!;
      const left: number[] = [];
      const right: number[] = [];
      for (let m: number = 0; m < node.members.length; ++m) {
        const hair: number = node.members[m]!;
        const row: Float64Array = rows.get(hair)!;
        let place: number = 0;
        for (let i: number = 0; i < dim; ++i) place += row[i]! * normal[i]!;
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
    const nodeCount: number = nodes.length;
    const next: number[][] = Array.from(
      { length: nodeCount },
      (): number[] => [],
    );
    const leaders: Float64Array[] = new Array<Float64Array>(nodeCount);
    const leaderLocks: Int32Array = new Int32Array(nodeCount);
    const bySeam: Map<string, number[]> = new Map();
    for (let i: number = 0; i < nodeCount; ++i) {
      const node: INode = nodes[i]!;
      leaders[i] = rows.get(node.leader)!;
      leaderLocks[i] = locks.of[node.leader]!;
      let list: number[] | undefined = bySeam.get(node.seam);
      if (list === undefined) {
        list = [];
        bySeam.set(node.seam, list);
      }
      list.push(i);
    }
    for (const group of bySeam.values()) {
      const groupLen: number = group.length;
      const nearAt: number[][] = Array.from(
        { length: groupLen },
        (): number[] => [],
      );
      const nearDist: number[][] = Array.from(
        { length: groupLen },
        (): number[] => [],
      );
      const insertNear = (slot: number, target: number, dist: number): void => {
        const ats: number[] = nearAt[slot]!;
        const dists: number[] = nearDist[slot]!;
        let pos: number = ats.length;
        if (pos === 12 && dist >= dists[11]!) return;
        while (
          pos > 0 &&
          (dist < dists[pos -
          1]! ||
          (dist === dists[pos -
          1]! &&
          target < ats[pos -
          1]!))
        )
          --pos;
        if (ats.length < 12) {
          ats.push(target);
          dists.push(dist);
        }
        for (let k: number = ats.length - 1; k > pos; --k) {
          ats[k] = ats[k - 1]!;
          dists[k] = dists[k - 1]!;
        }
        ats[pos] = target;
        dists[pos] = dist;
      };
      for (let a: number = 0; a < groupLen; ++a) {
        const i: number = group[a]!;
        const li: Float64Array = leaders[i]!;
        const distsA: number[] = nearDist[a]!;
        for (let b: number = a + 1; b < groupLen; ++b) {
          const j: number = group[b]!;
          const distsB: number[] = nearDist[b]!;
          const boundA: number = distsA.length === 12 ? distsA[11]! : Infinity;
          const boundB: number = distsB.length === 12 ? distsB[11]! : Infinity;
          const cutoff: number = boundA > boundB ? boundA : boundB;
          const d: number = measureBounded(li, leaders[j]!, cutoff);
          if (d <= boundA) insertNear(a, j, d);
          if (d <= boundB) insertNear(b, i, d);
        }
      }
      for (let a: number = 0; a < groupLen; ++a) {
        const i: number = group[a]!;
        const node: INode = nodes[i]!;
        const li: Float64Array = leaders[i]!;
        const lockI: number = leaderLocks[i]!;
        const ats: number[] = nearAt[a]!;
        const dists: number[] = nearDist[a]!;
        const nearLen: number = ats.length;
        for (let m: number = 0; m < node.members.length; ++m) {
          const hair: number = node.members[m]!;
          let best: number = i;
          if (hair !== node.leader) {
            const row: Float64Array = rows.get(hair)!;
            const hairLock: number = locks.of[hair]!;
            let score: number = measure(row, li) +
              (lockI === hairLock ? 0 : 0.0002);
            const limit: number = 4 * score;
            for (let n: number = 0; n < nearLen; ++n) {
              if (dists[n]! > limit) break;
              const at: number = ats[n]!;
              const penalty: number = leaderLocks[at] === hairLock ? 0 : 0.0002;
              const budget: number = score - penalty;
              if (budget <= 0) continue;
              const d: number = measureBounded(row, leaders[at]!, budget);
              if (d < budget) {
                const other: number = d + penalty;
                if (other < score) {
                  best = at;
                  score = other;
                }
              }
            }
          }
          next[best]!.push(hair);
        }
      }
    }
    return next.map((members: number[], i: number): IHumanHairGroup => {
      const { leader }: INode = analyse(
        members.sort((p: number, q: number): number => p - q),
        nodes[i]!.seam,
      );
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
function routeOf(
  { positions, points }: IHumanHairStrands,
  hair: number,
  centre: AutoMovieVector3Tuple,
): number {
  for (let k: number = 1; k < points; ++k) {
    const at: number = 3 * (points * hair + k);
    const ahead: number = positions[at]! - centre[0] + 0.01;
    if (positions[at +
      1]! - centre[1] < -0.08 && Math.abs(ahead) > 0.012)
      return ahead < 0 ? 1 : 2;
  }
  return 0;
}

/** Thirteen places, three bends, the length and five stations of one hair, metres. */
function describe(
  { positions, points }: IHumanHairStrands,
  hair: number,
): Float64Array {
  const row: Float64Array = new Float64Array(PLACES + 9 + 1 + 15);
  const start: number = 3 * points * hair;
  const arc: Float64Array = new Float64Array(points);
  for (let k: number = 1; k < points; ++k) {
    const at: number = start + 3 * k;
    arc[k] = arc[k - 1]! + AutoMovieGeometryMath.hypot(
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
      row[PLACES +
        3 * j +
        axis] =
        0.65 * (row[at -
        3]! - 2 * row[at]! +
        row[at +
        3]!);
    }
  row[PLACES + 9] = 0.45 * length;
  // The source's hairs have 24 stations, of which these are the 4th, 8th and so on.
  for (let j: number = 0; j < 5; ++j) {
    const station: number = Math.round((4 * j + 4) / 23 * (points - 1));
    for (let axis: number = 0; axis < 3; ++axis)
      row[PLACES +
        10 +
        3 * j +
        axis] =
        1.5 * positions[start +
        3 * station +
        axis]!;
  }
  return row;
}

function measure(a: Float64Array, b: Float64Array): number {
  let sum: number = 0;
  for (let i: number = 0; i < a.length; ++i) {
    const diff: number = a[i]! - b[i]!;
    sum += diff * diff;
  }
  return sum;
}

function measureBounded(
  a: Float64Array,
  b: Float64Array,
  limit: number,
): number {
  let sum: number = 0;
  for (let i: number = 0; i < a.length; ++i) {
    const diff: number = a[i]! - b[i]!;
    sum += diff * diff;
    if (sum > limit) return sum;
  }
  return sum;
}

/** Steps of equal length along a hair. */
const SPANS: number = 12;
const PLACES: number = 3 * (SPANS + 1);
