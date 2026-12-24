import type { IAutoMoviePerformanceReader as Reader } from "@automovie/interface";

import { bearsLoad } from "../human-action/bearsLoad";

/** Plan closed contact windows on the increasing cast grid, including shared handoffs. */
export function planBearings(reader: Reader, grid: number[]) {
  const start = grid[0]!, end = grid[grid.length - 1]!;
  const index = new Map<number, number>();
  for (let i = 0; i < grid.length; ++i) index.set(grid[i]!, i);
  const changes = new Map<string, Map<number, IChange>>();
  const extra = new Set<number>();
  const missing = new Map<string, number>();
  // Public windows remain clipped to their actions. Playback holds the
  // endpoint pose while a base waits for a cue or its next partner.
  // Extend only measured bearings touching that exact boundary.
  const bases = new Map<string, Reader.IAction[]>();
  for (const row of reader.actions) if (row.overlay === null) {
    const list = bases.get(row.performer) ?? [];
    list.push(row);
    bases.set(row.performer, list);
  }
  const rests = new Map<string, Map<number, { until: number; base: Reader.IAction["exitBase"] }>>();
  const prefixes = new Map<string, number>();
  for (const [id, list] of bases) {
    list.sort((a, b) => a.interval.start - b.interval.start);
    const first = list[0]!;
    if (first.entryBase === "standing" && first.interval.start > start)
      prefixes.set(id, first.interval.start);
    for (const [i, row] of list.entries()) {
      const until = list[i + 1]?.interval.start ?? end;
      const base = row.exitBase;
      if ((base !== "standing" &&
        base !== "seated" &&
        base !== "kneeling" &&
        base !== "lying") ||
          row.interval.end >= until) continue;
      const idle = rests.get(id) ??
        new Map<number, { until: number; base: Reader.IAction["exitBase"] }>();
      idle.set(row.interval.end, { until, base });
      rests.set(id, idle);
    }
  }
  for (const [ordinal, c] of reader.contacts.entries()) {
    if (c.start > c.end || !bearsLoad(c)) continue;
    const ground = c.kind === "plant" && c.support.kind === "ground" &&
      (c.part === "leftFoot" || c.part === "rightFoot");
    const from = ground && prefixes.get(c.performer) === c.start
      ? start
      : c.start;
    const rest = rests.get(c.performer)?.get(c.end);
    const seat = rest?.base === "seated" &&
      c.kind === "seat" &&
      c.part === "seat" &&
      c.support.kind !== "person";
    const floor = (rest?.base === "kneeling" || rest?.base === "lying") &&
      c.support.kind === "ground" && c.kind !== "grip" && c.kind !== "strike";
    const to = rest && (ground || seat || floor) ? rest.until : c.end;
    if (from > end || to < start) continue;
    if (c.kind === "grip" && c.support.kind !== "ground" &&
        (c.support.kind !== "prop" ||
          c.support.followDisplayedHand ||
          c.support.materialParticle !== undefined)) continue;
    const schedule = changes.get(c.performer) ?? new Map<number, IChange>();
    changes.set(c.performer, schedule);
    function change(time: number): IChange {
      const event = schedule.get(time) ?? { enter: [], leave: [] };
      schedule.set(time, event);
      return event;
    }
    change(Math.max(start, from)).enter.push(ordinal);
    change(Math.min(end, to)).leave.push(ordinal);
  }
  const tracks = new Map<string, (time: number) => Reader.IContact[]>();
  for (const [id, schedule] of changes) {
    const events = [...schedule].sort(([a], [b]) => a - b);
    const active = new Set<number>();
    const intervals = new Array<{ time: number; at: Reader.IContact[]; after: Reader.IContact[] }>(
      events.length,
    );
    for (let i = 0; i < events.length; ++i) {
      const [time, event] = events[i]!;
      for (let k = 0; k < event.enter.length; ++k) active.add(event.enter[k]!);
      // Preserve source order and multiplicity even when the same contact is repeated.
      const order = [...active].sort((a, b) => a - b);
      const at: Reader.IContact[] = new Array(order.length);
      for (let k = 0; k < order.length; ++k)
        at[k] = reader.contacts[order[k]!]!;
      for (let k = 0; k < event.leave.length; ++k)
        active.delete(event.leave[k]!);
      let after: Reader.IContact[];
      if (event.leave.length) {
        after = [];
        for (let k = 0; k < order.length; ++k) {
          const key = order[k]!;
          if (active.has(key)) after.push(reader.contacts[key]!);
        }
      } else {
        after = at;
      }
      const next = events[i + 1];
      if (next && after.length === 2 && after[0]!.part !== after[1]!.part &&
          (after[0]!.part === "leftFoot" || after[0]!.part === "rightFoot") &&
          (after[1]!.part === "leftFoot" || after[1]!.part === "rightFoot")) {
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
              const other = left > time && left < middle
                ? left
                : middle + (next[0] - middle) / 2;
              if (other !== middle && other < next[0]) extra.add(other);
            }
          } else if (last < first) missing.set(id, time);
        }
      }
      intervals[i] = { time, at, after };
    }
    let cursor = 0;
    tracks.set(id, (time) => {
      while (cursor < intervals.length && intervals[cursor]!.time < time)
        ++cursor;
      if (intervals[cursor]?.time === time) return intervals[cursor]!.at;
      return intervals[cursor - 1]?.after ?? [];
    });
  }
  return {
    tracks,
    missing,
    times: extra.size ? [...grid, ...extra].sort((a, b) => a - b) : grid,
  };
}

interface IChange {
  enter: number[];
  leave: number[];
}
