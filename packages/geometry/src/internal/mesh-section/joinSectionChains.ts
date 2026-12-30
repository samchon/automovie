import { hypotBinary64 } from "../binary64/binary64Operations";
import { createBinaryMinHeap } from "../priority-queue/createBinaryMinHeap";

type Point = [number, number];

interface IEnd {
  owner: number;
  head: boolean;
  point: Point;
  x: number;
  y: number;
  rank: number;
}

interface IJoin {
  source: IEnd;
  i: number;
  j: number;
  left: number;
  right: number;
  flipI: boolean;
  flipJ: boolean;
  gap: number;
}

/** Preserve the scan's tie order even after removing chains from the middle. */
function before(a: IJoin, b: IJoin): boolean {
  if (a.gap !== b.gap) return a.gap < b.gap;
  if (a.i !== b.i) return a.i < b.i;
  if (a.j !== b.j) return a.j < b.j;
  if (a.flipI !== b.flipI) return !a.flipI;
  return !a.flipJ && b.flipJ;
}

/**
 * Join the closest ends in two passes, permitting reversal only in the second.
 * Joining never creates a new endpoint coordinate. Keep endpoints in spatial
 * order and transfer the surviving ends to the left slot. Each end queues
 * only its nearest join, even when every gap is within reach. An invalidated
 * nearest join bounds the remaining choices until popped. Both directions
 * of a newly possible join are considered at the changed end.
 */
export function joinSectionChains(
  open: Point[][],
  closed: Point[][],
  gaps: string[],
  bridge: number,
  near: number,
): number {
  const reach: number = Math.max(bridge, near);
  const versions = new Uint32Array(open.length);
  const heads: IEnd[] = [];
  const tails: IEnd[] = [];
  const ends: IEnd[] = [];
  let remaining: number = open.length;
  let minY: number = Infinity;
  let maxY: number = -Infinity;
  let minX: number = Infinity;
  let maxX: number = -Infinity;
  function endpoint(owner: number, head: boolean, point: Point): IEnd {
    const [x, y] = point;
    const end: IEnd = { owner, head, point, x, y, rank: 0 };
    minX = Math.min(minX, x);
    maxX = Math.max(maxX, x);
    minY = Math.min(minY, y);
    maxY = Math.max(maxY, y);
    ends.push(end);
    return end;
  }
  for (let i: number = 0; i < open.length; ++i) {
    heads.push(endpoint(i, true, open[i]![0]!));
    tails.push(endpoint(i, false, open[i]!.at(-1)!));
  }
  const axis: "x" | "y" = maxX - minX >= maxY - minY ? "x" : "y";
  ends.sort((a: IEnd, b: IEnd): number => a[axis] - b[axis]);
  for (let k: number = 0; k < ends.length; ++k) ends[k]!.rank = k;

  for (const reversible of [false, true]) {
    if (remaining === 0) break;
    const queue = createBinaryMinHeap(before);
    function nearest(source: IEnd): void {
      let best: IJoin | undefined;
      let bound: number = reach;
      function offer(a: IEnd, b: IEnd, gap: number): void {
        const i: number = a.owner;
        const j: number = b.owner;
        if (a.head && !b.head) return;
        if (i === j) {
          if (a.head || !b.head || open[i]!.length < 3) return;
        } else if (!reversible && (a.head || !b.head)) return;
        const join: IJoin = {
          source, i, j, gap, flipI: a.head, flipJ: !b.head,
          left: versions[i]!, right: versions[j]!,
        };
        if (best === undefined || before(join, best)) {
          best = join;
          bound = gap;
        }
      }
      for (let step: number = -1; step <= 1; step += 2) {
        for (let k: number = source.rank + step; k >= 0 && k < ends.length; k += step) {
          const other: IEnd = ends[k]!;
          // Allow for rounding in the scaled distance before rejecting an axis.
          if (Math.abs(source[axis] - other[axis]) > bound * (1 + 4 * Number.EPSILON) + Number.MIN_VALUE)
            break;
          if (other.owner < 0) continue;
          const gap: number = hypotBinary64(source.x - other.point[0], source.y - other.point[1]);
          if (!(gap <= bound)) continue;
          offer(source, other, gap);
          offer(other, source, gap);
        }
      }
      if (best !== undefined) queue.push(best);
    }
    for (const end of ends) if (end.owner >= 0) nearest(end);
    while (queue.size() > 0) {
      const { source, i, j, left, right, flipI, flipJ, gap } = queue.pop();
      if (versions[i] !== left || versions[j] !== right) {
        // A changed source already queued its replacement at the merge.
        if ((source.owner === i && versions[i] === left) ||
            (source.owner === j && versions[j] === right))
          nearest(source);
        continue;
      }
      if (gap > near)
        gaps.push(
          `bridged: ${gap.toFixed(3)} mm${flipI || flipJ ? " (a chain reversed)" : ""}`,
        );
      const a: Point[] = open[i]!;
      --remaining;
      versions[i] = left + 1;
      if (i === j) {
        tails[i]!.owner = -1;
        heads[i]!.owner = -1;
        if (gap <= near) a.pop();
        closed.push(a);
        continue;
      }
      versions[j] = right + 1;
      const b: Point[] = open[j]!;
      if (flipI) a.reverse();
      if (flipJ) b.reverse();
      const head: IEnd = flipI ? tails[i]! : heads[i]!;
      const tail: IEnd = gap <= near && b.length === 1
        ? (flipI ? heads[i]! : tails[i]!)
        : (flipJ ? heads[j]! : tails[j]!);
      tails[j]!.owner = -1;
      heads[j]!.owner = -1;
      tails[i]!.owner = -1;
      heads[i]!.owner = -1;
      for (let k: number = gap > near ? 0 : 1; k < b.length; ++k) a.push(b[k]!);
      b.length = 0;
      heads[i] = head;
      tails[i] = tail;
      head.head = true;
      tail.head = false;
      tail.owner = i;
      head.owner = i;
      nearest(head);
      nearest(tail);
    }
  }
  return remaining;
}
