import { createIndexMinHeap } from "../priority-queue/createIndexMinHeap";

/**
 * Share `total` bars among runs so that the longest bar is as short as it can be. Each run
 * keeps one bar at least, so there are more than `total` where there are more runs.
 */
export function shareBars(lengths: readonly number[], total: number): number[] {
  const counts: number[] = lengths.map(() => 1);
  if (total <= lengths.length || !lengths.length) return counts;
  if (lengths.length === 1) return [total];
  if (total === lengths.length + 1) {
    let longest: number = 0;
    for (let i: number = 1; i < lengths.length; ++i)
      if (lengths[i]! > lengths[longest]!) longest = i;
    counts[longest] = 2;
    return counts;
  }
  // A negative key takes the longest bar first. Equal lengths retain
  // their original run order, including coincident zero-length runs.
  const heap: ReturnType<typeof createIndexMinHeap> = createIndexMinHeap();
  for (let i: number = 0; i < lengths.length; ++i) heap.push(-lengths[i]!, i);
  for (let left: number = total - lengths.length; left > 0; --left) {
    const most: number = heap.pop();
    ++counts[most]!;
    if (left > 1) heap.push(-lengths[most]! / counts[most]!, most);
  }
  return counts;
}
