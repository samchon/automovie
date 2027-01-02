import { prepareActivity } from "../frame-moving/prepareActivity";
import type { ITimed } from "../leg-solving/ITimed";
import { statementInterval } from "../schedule-setting/statementInterval";

/**
 * Sweep the resolved clock once for every second at which a statement can ask for a pose.
 *
 * Every wish, contact, coupling and path asks at both of its ends and a row of keys at each key. At a
 * second that two statements share, the one that ends and the one that begins both count. Nothing of
 * it reads a frame or a solved pose, so all steps of a play share it. Other seconds need another one.
 */
export function prepareTargetTimes({ staging, schedule: { seconds }, begin }: ITimed): prepareTargetTimes.ITimes {
  const beginSecond: number = begin === 0 ? -Infinity : seconds[begin]!;
  const activity = prepareActivity(staging, seconds);
  const asked = new Map<number, { readonly statements: number[]; readonly keys: number[] }>();
  const ask = (second: number, number: number, isKey: boolean): void => {
    let row = asked.get(second);
    if (row === undefined) asked.set(second, row = { statements: [], keys: [] });
    // The keys of one row can name one second by several moments.
    if (row.statements.at(-1) === number) return;
    row.statements.push(number);
    if (isKey) row.keys.push(number);
  };
  const bases = sweepIntervals();
  const wishes = sweepIntervals();
  for (const [number, resolved] of staging.statements.entries()) {
    const { type } = resolved.statement;
    if (type === "keys") {
      // A singleton at birth can be the body's first target in this leg.
      const span = statementInterval(staging, seconds, number);
      if (span === null || span.end < beginSecond || (span.end === beginSecond && span.start < beginSecond)) continue;
      for (const { moment } of activity.keys(resolved).keys)
        if (seconds[moment] !== Infinity) ask(seconds[moment]!, number, true);
      continue;
    }
    if (type !== "base" && type !== "goal" && type !== "relation" && type !== "coupling" && type !== "path") continue;
    const { start, end } = statementInterval(staging, seconds, number);
    (type === "base" ? bases : wishes).add(number, start, end);
    // A coordinate that runs at a rate arrives nowhere.
    if (type === "base" || (resolved.statement.type === "path" && resolved.statement.course.type === "rate")) continue;
    ask(start, number, false);
    ask(end, number, false);
  }
  const basesAt = bases.begin();
  const wishesAt = wishes.begin();
  return {
    activity,
    rows: [...asked].sort(([a], [b]) => a - b).map(([second, { statements, keys }]) => {
      const held = wishesAt(second);
      return {
        second, statements, held, bases: basesAt(second),
        active: keys.length ? [...held, ...keys].sort((a, b) => a - b) : held,
      };
    }),
  };
}
export namespace prepareTargetTimes {
  /** Everything that a clock alone decides about the targets. */
  export interface ITimes {
    /** The keys of this clock, shared by everything that asks for them. */
    readonly activity: ReturnType<typeof prepareActivity>;

    /** The seconds at which something can ask for a pose, rising. */
    readonly rows: readonly IRow[];
  }

  /** One second. Its lists hold statement numbers in rising order. */
  export interface IRow {
    readonly second: number;

    /** Those with an end or a key here. */
    readonly statements: readonly number[];

    /** Wishes, contacts, couplings and paths whose interval holds the second, both ends included. */
    readonly held: readonly number[];

    /** `held` with the rows of keys that have one here. */
    readonly active: readonly number[];

    /** Bases whose interval holds the second, both ends included. */
    readonly bases: readonly number[];
  }
}

/** Read which closed intervals hold rising seconds, with one visit to each end. */
function sweepIntervals() {
  const starts: IEdge[] = [];
  const ends: IEdge[] = [];
  return {
    add(number: number, start: number, end: number): void {
      if (start > end) return;
      starts.push({ time: start, number });
      ends.push({ time: end, number });
    },
    /** The seconds that are asked must not fall. */
    begin(): (second: number) => readonly number[] {
      const byTime = (a: IEdge, b: IEdge): number => (a.time !== b.time ? a.time - b.time : a.number - b.number);
      starts.sort(byTime);
      ends.sort(byTime);
      const open = new Set<number>();
      let begun = 0;
      let ended = 0;
      let list: readonly number[] = [];
      return (second) => {
        const [from, to] = [begun, ended];
        // Open before closing, so that both statements at a shared end are there.
        for (; begun < starts.length && starts[begun]!.time <= second; ++begun) open.add(starts[begun]!.number);
        for (; ended < ends.length && ends[ended]!.time < second; ++ended) open.delete(ends[ended]!.number);
        if (from !== begun || to !== ended) list = [...open].sort((a, b) => a - b);
        return list;
      };
    },
  };
}

/** One end of an interval. */
interface IEdge {
  readonly time: number;
  readonly number: number;
}
