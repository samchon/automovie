import type { IAutoMoviePerformanceReader as Reader } from "@automovie/interface";

import { bearsLoad } from "../human-action/bearsLoad";

interface IChange {
  enter: number[];
  leave: number[];
}

/** Plan closed contact windows on the increasing cast grid, including shared handoffs. */
export function planBearings(reader: Reader, grid: number[]) {
  const start = grid[0]!, end = grid[grid.length - 1]!;
  const index = new Map(grid.map((time, i) => [time, i]));
  const changes = new Map<string, Map<number, IChange>>();
  const extra = new Set<number>();
  const missing = new Map<string, number>();
  for (const [ordinal, c] of reader.contacts.entries()) {
    if (c.start > end || c.end < start || c.start > c.end || !bearsLoad(c)) continue;
    if (c.kind === "grip" && c.support.kind !== "ground" &&
        (c.support.kind !== "prop" || c.support.followDisplayedHand || c.support.materialParticle !== undefined)) continue;
    const schedule = changes.get(c.performer) ?? new Map<number, IChange>();
    changes.set(c.performer, schedule);
    function change(time: number): IChange {
      const event = schedule.get(time) ?? { enter: [], leave: [] };
      schedule.set(time, event);
      return event;
    }
    change(Math.max(start, c.start)).enter.push(ordinal);
    change(Math.min(end, c.end)).leave.push(ordinal);
  }
  const tracks = new Map<string, (time: number) => Reader.IContact[]>();
  for (const [id, schedule] of changes) {
    const events = [...schedule].sort(([a], [b]) => a - b);
    const active = new Set<number>();
    const intervals = events.map(([time, event], i) => {
      for (const c of event.enter) active.add(c);
      // Preserve source order and multiplicity even when the same contact is repeated.
      const order = [...active].sort((a, b) => a - b);
      const at = order.map((key) => reader.contacts[key]!);
      for (const c of event.leave) active.delete(c);
      const after = event.leave.length ? order.filter((key) => active.has(key)).map((key) => reader.contacts[key]!) : at;
      const next = events[i + 1];
      if (next && after.length === 2 && after[0]!.part !== after[1]!.part &&
          after.every((c) => c.part === "leftFoot" || c.part === "rightFoot")) {
        // The grid contains every contact endpoint. A simultaneous change
        // adds a third bearing there, leaving only interior mass samples.
        const first = index.get(time)! + Number(event.leave.length > 0);
        const last = index.get(next[0])! - Number(next[1].enter.length > 0);
        if (last <= first) {
          const middle = time + (next[0] - time) / 2;
          if (time < middle && middle < next[0]) {
            if (grid[first] !== middle || last < first) extra.add(middle);
            if (last < first || grid[first] === middle) {
              const left = time + (middle - time) / 2;
              const other = left > time && left < middle ? left : middle + (next[0] - middle) / 2;
              if (other !== middle && other < next[0]) extra.add(other);
            }
          } else if (last < first) missing.set(id, time);
        }
      }
      return { time, at, after };
    });
    let cursor = 0;
    tracks.set(id, (time) => {
      while (cursor < intervals.length && intervals[cursor]!.time < time) ++cursor;
      if (intervals[cursor]?.time === time) return intervals[cursor]!.at;
      return intervals[cursor - 1]?.after ?? [];
    });
  }
  return { tracks, missing, times: extra.size ? [...grid, ...extra].sort((a, b) => a - b) : grid };
}
