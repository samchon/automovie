import type { IDegreeHeap } from "./IDegreeHeap";
import { precedesByDegree } from "./precedesByDegree";

/**
 * Restore heap order at one key.
 *
 * Construction only descends, since parent heaps do not yet exist.
 */
export function repairDegreeHeap(
  { heap, degrees, positions }: IDegreeHeap,
  start: number,
  rise: boolean,
): void {
  let at: number = start;
  const id: number = heap[at]!;
  while (rise && at > 0) {
    const parent: number = (at - 1) >>> 1;
    if (!precedesByDegree(degrees, id, heap[parent]!)) break;
    heap[at] = heap[parent]!;
    positions[heap[at]!] = at;
    at = parent;
  }
  while (2 * at + 1 < heap.length) {
    let child: number = 2 * at + 1;
    if (
      child + 1 < heap.length &&
      precedesByDegree(degrees, heap[child + 1]!, heap[child]!)
    )
      child++;
    if (!precedesByDegree(degrees, heap[child]!, id)) break;
    heap[at] = heap[child]!;
    positions[heap[at]!] = at;
    at = child;
  }
  heap[at] = id;
  positions[id] = at;
}
