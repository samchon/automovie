import type { IAutoMovieResolveContactEvents } from "@automovie/interface";

import { compareCodeUnits } from "../text-order/compareCodeUnits";
import type { IContactIslandGroup } from "./IContactIslandGroup";

interface IHeapEntry {
  stream: number;
  cursor: number;
  time: number;
  strikerId: string;
}

/** True when `a` precedes `b` under the global earliest-contact tie-break. */
function before(a: IHeapEntry, b: IHeapEntry): boolean {
  return (
    a.time < b.time ||
    (a.time === b.time && compareCodeUnits(a.strikerId, b.strikerId) < 0)
  );
}

/**
 * Deterministically k-way merge per-island event-group streams into one global
 * event sequence ordered by ascending contact time and ties by striker weapon
 * id (`earlierContactFound`), keeping each striker's mutual `carried` stop
 * paired immediately behind it and preserving intra-island causal order.
 *
 * @param streams Non-empty event-group streams, one per active island.
 * @returns Merged flat contact events.
 */
export function mergeContactIslandGroups(
  streams: readonly (readonly IContactIslandGroup[])[],
): IAutoMovieResolveContactEvents.IEvent[] {
  if (streams.length === 0) return [];
  if (streams.length === 1) {
    const out: IAutoMovieResolveContactEvents.IEvent[] = [];
    for (const group of streams[0]!) out.push(...group.events);
    return out;
  }

  const heap: IHeapEntry[] = [];
  for (let s: number = 0; s < streams.length; ++s) {
    const list: readonly IContactIslandGroup[] = streams[s]!;
    if (list.length === 0) continue;
    const first: IContactIslandGroup = list[0]!;
    let at: number = heap.length;
    const entry: IHeapEntry = {
      stream: s,
      cursor: 0,
      time: first.time,
      strikerId: first.strikerId,
    };
    heap.push(entry);
    while (at > 0) {
      const parent: number = (at - 1) >> 1;
      if (!before(entry, heap[parent]!)) break;
      heap[at] = heap[parent]!;
      at = parent;
    }
    heap[at] = entry;
  }

  const out: IAutoMovieResolveContactEvents.IEvent[] = [];
  while (heap.length > 0) {
    const head: IHeapEntry = heap[0]!;
    const list: readonly IContactIslandGroup[] = streams[head.stream]!;
    out.push(...list[head.cursor]!.events);
    const nextCursor: number = head.cursor + 1;
    let moved: IHeapEntry;
    if (nextCursor < list.length) {
      const nextGroup: IContactIslandGroup = list[nextCursor]!;
      head.cursor = nextCursor;
      head.time = nextGroup.time;
      head.strikerId = nextGroup.strikerId;
      moved = head;
    } else {
      const last: IHeapEntry = heap.pop()!;
      if (heap.length === 0) break;
      moved = last;
    }
    let at: number = 0;
    const count: number = heap.length;
    for (;;) {
      const left: number = at * 2 + 1;
      if (left >= count) break;
      const right: number = left + 1;
      const bestChild: number =
        right < count && before(heap[right]!, heap[left]!) ? right : left;
      if (!before(heap[bestChild]!, moved)) break;
      heap[at] = heap[bestChild]!;
      at = bestChild;
    }
    heap[at] = moved;
  }
  return out;
}
