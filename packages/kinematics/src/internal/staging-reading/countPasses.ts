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
): number | null {
  const { report, moments, entries } = reading;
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
  const isUnsure = prepareUnsurePass(entries);
  const unsure: readonly boolean[] = moments.map(({ statement }) => isUnsure(statement));
  const durations = reading.durations.filter((
    { from: first, to: last, statement },
  ): boolean => !unsure[first] && !unsure[last] && !isUnsure(statement));
  const greatest: number = -leastDistances(moments, durations, until)[begin]!;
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
