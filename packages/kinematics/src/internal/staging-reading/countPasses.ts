import { AutoMovieGeometryRigReadingOperations as Reading } from "@automovie/geometry";
import type { IAutoMovieStagingCycle } from "@automovie/interface";

import type { IReading } from "./IReading";
import type { IReadingEntry } from "./IReadingEntry";
import { findMoment } from "./findMoment";
import { findStop } from "./findStop";
import { leastDistances } from "./leastDistances";
import { prepareUnsurePass } from "./prepareUnsurePass";
import { readNumber } from "./readNumber";

/**
 * Count the passes that a cycle until a moment can need: the greatest time that all bounds
 * leave between its begin and that moment, in passes of the least length.
 *
 * @returns `null` with the fault in the report when nothing bounds the count.
 */
export function countPasses(
  reading: IReading,
  entry: IReadingEntry,
  { from, period: { least } }: IAutoMovieStagingCycle,
  distances = prepareBounds(reading),
): number | null {
  const { report } = reading;
  const { segments, node } = entry;
  if (least === undefined) {
    Reading.addFinding(report, {
      kind: "missing",
      segments: [...segments, "period", "least"],
      value: node.id,
      expected: "The least length of a pass",
      reason: `"${node.id}" runs until a moment, and nothing bounds how many passes that takes.`,
      fix: "State the least seconds of a pass.",
      remedy: { at: [...segments, "until"], to: { type: "passes", count: 1 } },
    });
    return null;
  }
  const until: number = findStop(reading, entry);
  const begin: number = findMoment(reading, entry, from, [...segments, "from"]);
  // What only a later pass asks for says nothing about the time, because that pass may never run.
  const greatest: number = -distances(until)[begin]!;
  if (greatest === Infinity) {
    Reading.addFinding(report, {
      kind: "missing",
      segments: [...segments, "until", "at"],
      value: node.id,
      expected: "A moment with a greatest distance from the begin of the cycle",
      reason: `Nothing bounds how long "${node.id}" can run.`,
      fix: "State the greatest seconds up to that moment, or up to the end of the staging.",
    });
    return null;
  }
  const length: number = readNumber(
    reading,
    entry,
    [...segments, "period", "least"],
    least,
    { above: 0, unit: "s" },
  );
  if (!(length > 0)) return null;
  const count: number = Math.max(1, Math.ceil(greatest / length));
  if (!Number.isSafeInteger(count) || count > MAX_CYCLE_PASSES) {
    Reading.addFinding(report, {
      kind: "range",
      segments: [...segments, "period", "least"],
      value: count,
      expected: `At most ${MAX_CYCLE_PASSES} passes`,
      reason: `"${node.id}" could need ${count} passes, which exceeds the representable cycle limit.`,
      fix: "State a longer least pass duration or a shorter bound up to the stop moment.",
    });
    return null;
  }
  return count;
}

/** Maximum number of cycle passes that can be unrolled into explicit statement entries. */
const MAX_CYCLE_PASSES: number = 100_000;

/** All open cycles in one reading use its final bounds. New offsets may add moments while counting. */
export function prepareBounds(reading: IReading): (until: number) => Float64Array {
  const isUnsure = prepareUnsurePass(reading.entries);
  const { moments, durations } = reading;
  const doubtful: boolean[] = [];
  const fixed: IReading["durations"] = [];
  let next: number = 0;
  // Keep two alternating bounds without retaining one distance table per stop.
  const known = new Map<number, Float64Array>();
  return (until) => {
    if (doubtful.length !== moments.length || next !== durations.length) {
      for (let i = doubtful.length; i < moments.length; ++i)
        doubtful.push(isUnsure(moments[i]!.statement));
      for (; next < durations.length; ++next) {
        const duration = durations[next]!;
        if (!doubtful[duration.from] && !doubtful[duration.to] && !isUnsure(duration.statement))
          fixed.push(duration);
      }
      known.clear();
    }
    const previous = known.get(until);
    if (previous) return previous;
    const distances = leastDistances(moments, fixed, until);
    if (known.size === 2) known.delete(known.keys().next().value!);
    known.set(until, distances);
    return distances;
  };
}
