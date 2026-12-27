import type { IMovement } from "../leg-solving/IMovement";
import type { IRootSection } from "./IRootSection";

/**
 * Let the curves of a root count where a mass or the way to a target leads it.
 *
 * No statement gives such a root a place, so its sections say that it rests. It has places of its
 * own there all the same, like one that a base states. A section that is led for a part of its time
 * alone is divided there, and in the rest of it the root stands where it has been left. Of several that lead it at
 * one time the last one has written the curves, so its axes count.
 */
export function ledSections(
  sections: readonly IRootSection[],
  led: readonly IMovement.ILed[],
): readonly IRootSection[] {
  if (!led.length) return sections;
  const byBody = new Map<number, IMovement.ILed[]>();
  for (const one of led) {
    const { body } = one;
    let own = byBody.get(body);
    if (own === undefined) byBody.set(body, own = []);
    own.push(one);
  }
  const readers = new Map<number, ReturnType<typeof divide>>();
  return sections.flatMap((found): readonly IRootSection[] => {
    if (found.by !== "rest") return [found];
    const own = byBody.get(found.body);
    if (!own) return [found];
    let read = readers.get(found.body);
    if (!read) readers.set(found.body, read = divide(own));
    return read(found);
  });
}

/**
 * Even slots are the boundaries themselves, odd slots the open intervals just after them.
 * In reverse declaration order each slot belongs to the first way that reaches it.
 * Link filled slots to the next vacant one, so nested ways never paint the same slot twice.
 */
function divide(own: readonly IMovement.ILed[]) {
  const times = Array.from(new Set(own.flatMap(({ interval }) => [interval.start, interval.end]))).sort(
    (a, b) => a - b,
  );
  const positions = new Map(times.map((time, i) => [time, 2 * i]));
  const next = Int32Array.from({ length: times.length * 2 }, (_, i) => i);
  const ways: (IMovement.ILed | undefined)[] = [];
  function vacant(slot: number): number {
    while (next[slot] !== slot) {
      next[slot] = next[next[slot]!]!;
      slot = next[slot]!;
    }
    return slot;
  }
  for (let i = own.length - 1; i >= 0; --i) {
    const way = own[i]!;
    const end = positions.get(way.interval.end)!;
    for (
      let slot = vacant(positions.get(way.interval.start)!);
      slot <= end;
      slot = next[slot]!
    ) {
      ways[slot] = way;
      next[slot] = vacant(slot + 1);
    }
  }
  const changes: number[] = [];
  const leads: (IMovement.ILed | undefined)[] = [];
  for (let i = 0; i < times.length; ++i) {
    const before = ways[2 * i - 1];
    const after = ways[2 * i + 1];
    if (
      (before ===
      undefined) === (after ===
      undefined) &&
      before?.in === after?.in
    )
      continue;
    changes.push(times[i]!);
    leads.push(after);
  }
  return (section: IRootSection): readonly IRootSection[] => {
    const { start, end } = section.interval;
    const part = (
      from: number,
      to: number,
      way: IMovement.ILed | undefined,
    ): IRootSection => ({
      ...section,
      interval: { start: from, end: to },
      by: way ? "base" : "rest",
      ...(way?.in === undefined ? {} : { in: way.in }),
    });
    if (start === end)
      return [part(start, end, ways[positions.get(start) ?? (2 * after(times, start) - 1)])];
    const result: IRootSection[] = [];
    let from = start;
    for (let i = after(changes, start); from < end; ++i) {
      const to = Math.min(end, changes[i] ?? end);
      result.push(part(from, to, leads[i - 1]));
      from = to;
    }
    return result;
  };
}

/** First index whose time is strictly later. */
function after(times: readonly number[], second: number): number {
  let lo = 0;
  let hi = times.length;
  while (lo < hi) {
    const mid = lo + Math.floor((hi - lo) / 2);
    if (times[mid]! <= second) lo = mid + 1;
    else hi = mid;
  }
  return lo;
}
