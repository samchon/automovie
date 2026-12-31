import type { IAutoMovieStagedMotion } from "@automovie/interface";

/** Append impact and change times in the original event order, including equal seconds. */
export function addEventCuts(
  motion: IAutoMovieStagedMotion,
  bodies: ReadonlySet<number>,
  cuts: number[],
): void {
  if (bodies.size === 0) return;
  for (const event of motion.events)
    if ((event.kind === "impact" || event.kind === "change") && event.bodies.some((body) => bodies.has(body)))
      cuts.push(event.second);
}

export namespace addEventCuts {
  /** Keep the played and laid event lists separate within one measure context. */
  export function prepare(): (
    motion: IAutoMovieStagedMotion,
    bodies: ReadonlySet<number>,
    cuts: number[],
  ) => void {
    const indexes = new Map<IAutoMovieStagedMotion, Map<number, number[]>>();
    return (motion, bodies, cuts) => {
      if (bodies.size === 0 || motion.events.length === 0) return;
      if (bodies.size === motion.bodies.length) {
        addEventCuts(motion, bodies, cuts);
        return;
      }
      let rows = indexes.get(motion);
      if (!rows) {
        rows = new Map();
        for (const [ordinal, event] of motion.events.entries()) {
          if (event.kind !== "impact" && event.kind !== "change") continue;
          for (const body of event.bodies) {
            const list = rows.get(body);
            if (!list) rows.set(body, [ordinal]);
            else if (list.at(-1) !== ordinal) list.push(ordinal);
          }
        }
        indexes.set(motion, rows);
      }
      const heap: ICursor[] = [];
      for (const body of bodies) {
        const list = rows.get(body);
        if (list) heap.push({ list, index: 0, ordinal: list[0]! });
      }
      if (heap.length === 1) {
        for (const ordinal of heap[0]!.list) cuts.push(motion.events[ordinal]!.second);
        return;
      }
      for (let i = Math.floor(heap.length / 2) - 1; i >= 0; --i) sink(heap, i);
      let previous = -1;
      while (heap.length > 0) {
        const first = heap[0]!;
        // One incident event can belong to several selected bodies.
        // Distinct events at the same second still have distinct ordinals.
        if (first.ordinal !== previous) {
          previous = first.ordinal;
          cuts.push(motion.events[previous]!.second);
        }
        ++first.index;
        if (first.index < first.list.length) first.ordinal = first.list[first.index]!;
        else {
          const last = heap.pop()!;
          if (heap.length === 0) break;
          heap[0] = last;
        }
        sink(heap, 0);
      }
    };
  }
}

interface ICursor {
  readonly list: readonly number[];
  index: number;
  ordinal: number;
}

/** Restore the least ordinal after one list advances. */
function sink(heap: ICursor[], start: number): void {
  const row = heap[start]!;
  let at = start;
  while (2 * at + 1 < heap.length) {
    let next = 2 * at + 1;
    if (next + 1 < heap.length && heap[next + 1]!.ordinal < heap[next]!.ordinal) ++next;
    if (heap[next]!.ordinal >= row.ordinal) break;
    heap[at] = heap[next]!;
    at = next;
  }
  heap[at] = row;
}
