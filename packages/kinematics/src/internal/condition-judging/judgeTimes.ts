import type {
  AutoMovieCompilerSide,
  IAutoMovieMotionInterval,
} from "@automovie/interface";

import { holdsAt } from "../staged-motion/holdsAt";
import type { IJudgedLeaf } from "./IJudgedLeaf";
import type { ILeafPart } from "./ILeafPart";

/**
 * Prepare something that is there in known seconds and at no other ones.
 *
 * @param times Half-open intervals in any order.
 * @param holds False when it shall not be there.
 */
export function judgeTimes(
  times: readonly IAutoMovieMotionInterval[],
  holds: boolean,
  side: AutoMovieCompilerSide,
): IJudgedLeaf {
  // Merge sorted positive-width intervals once so both instant lookups and ask() sweeps are O(log N) / O(N).
  const sorted: readonly IAutoMovieMotionInterval[] =
    times.length <= 1 ? times : [...times].sort((a, b) => a.start - b.start || a.end - b.end);
  const merged: IAutoMovieMotionInterval[] = [];
  const instants: Set<number> = new Set();
  for (let i: number = 0; i < sorted.length; ++i) {
    const one: IAutoMovieMotionInterval = sorted[i]!;
    if (one.start === one.end) {
      instants.add(one.start);
      continue;
    }
    if (one.start > one.end) continue;
    const prev: IAutoMovieMotionInterval | undefined = merged.at(-1);
    if (prev !== undefined && one.start <= prev.end) {
      if (one.end > prev.end) merged[merged.length - 1] = { start: prev.start, end: one.end };
    } else merged.push(one);
  }
  const hasMergedAt = (start: number, end: number): boolean => {
    if (start === end && instants.has(start)) return true;
    let low: number = 0;
    let high: number = merged.length;
    while (low < high) {
      const mid: number = (low + high) >>> 1;
      if (merged[mid]!.start <= start) low = mid + 1;
      else high = mid;
    }
    const candidate: IAutoMovieMotionInterval | undefined = low > 0 ? merged[low - 1] : undefined;
    if (candidate === undefined) return false;
    return start < end
      ? candidate.start <= start && start < candidate.end
      : holdsAt(candidate, start, side);
  };
  const makePart = (start: number, end: number, isThere: boolean): ILeafPart => {
    const miss: number = isThere === holds ? 0 : Infinity;
    return {
      interval: { start, end },
      miss: { least: miss, most: miss, first: miss, last: miss },
      reached: miss,
      by: "proof",
      missing: null,
      value: null,
    };
  };
  const enclose = (start: number, end: number): ILeafPart =>
    makePart(start, end, hasMergedAt(start, end));
  return {
    measure: null,
    unit: "s",
    tolerance: 1,
    cost: 0,
    follows: false,
    enclose,
    ask: ({ start, end }) => {
      if (start === end) return [enclose(start, end)];
      const inside: number[] = [];
      for (let i: number = 0; i < sorted.length; ++i) {
        const one = sorted[i]!;
        if (one.start > start && one.start < end) inside.push(one.start);
        if (one.end > start && one.end < end) inside.push(one.end);
      }
      inside.sort((a, b) => a - b);
      const borders: number[] = [start];
      for (let i: number = 0; i < inside.length; ++i)
        if (inside[i] !== borders.at(-1)) borders.push(inside[i]!);
      if (borders.at(-1) !== end) borders.push(end);
      // Single sweep over sorted merged intervals matching sorted borders.
      const out: ILeafPart[] = [];
      let cursor: number = 0;
      for (let i: number = 0; i + 1 < borders.length; ++i) {
        const from: number = borders[i]!;
        const to: number = borders[i + 1]!;
        while (cursor < merged.length && merged[cursor]!.end <= from) ++cursor;
        const active: IAutoMovieMotionInterval | undefined = merged[cursor];
        const isThere: boolean =
          active !== undefined && active.start <= from && from < active.end;
        out.push(makePart(from, to, isThere));
      }
      return out;
    },
  };
}
