import type { IAutoMovieResolvedBody, IAutoMovieResolvedStatement, IAutoMovieStagingChoice } from "@automovie/interface";

import type { IReading } from "./IReading";
import type { IReadingEntry } from "./IReadingEntry";
import { addDuration } from "./addDuration";
import { findMoment } from "./findMoment";
import { isUnsurePass } from "./isUnsurePass";
import { isWithin } from "./isWithin";
import { statementBodyIds } from "./statementBodyIds";

/**
 * Write the bounds that follow from the staging as a whole: every moment lies between its
 * begin and its end, every statement in the time in which its bodies exist, and what a
 * choice causes between the choice and its end.
 *
 * A later pass of a cycle until a moment may never run. So nothing asks for its place before
 * an end.
 */
export function boundMoments(reading: IReading, bodies: readonly IAutoMovieResolvedBody[], statements: readonly IAutoMovieResolvedStatement[], end: number): void {
  const { entries, moments } = reading;
  const open: readonly IReadingEntry[] = entries.filter((entry): boolean => entry.node.type === "cycle" && entry.open);
  // The pass behind the last one of a cycle only measures the share of a member that is late.
  const beside: ReadonlySet<number> = new Set(entries.flatMap(({ cycle }): readonly number[] =>
    cycle !== null && cycle.phase > 0 ? cycle.begins.slice(-1) : []));
  if (end !== 1) addDuration(reading, null, end, 1, 0, 0);
  addDuration(reading, null, 0, 1, 0);
  for (let moment: number = 2; moment < moments.length; ++moment) {
    addDuration(reading, null, 0, moment, 0);
    if (beside.has(moment) === false && isUnsurePass(open, moments[moment]!.statement) === false) addDuration(reading, null, moment, 1, 0);
  }
  // A body whose change nobody has taken yet begins at the end. It has no time that could bound anything.
  const present: readonly IAutoMovieResolvedBody[] = bodies.filter(({ from }): boolean => from !== 1);
  for (const { from, to } of present) addDuration(reading, null, from, to, from === 0 && to === 1 ? 0 : reading.staging.tolerance.time);
  const limited: readonly IAutoMovieResolvedBody[] = present.filter(({ from, to }): boolean => from !== 0 || to !== 1);
  for (const entry of entries) {
    const { node, number, address } = entry;
    if (node.type === "choice") boundChoice(entry, node);
    if (number < 0 || limited.length === 0 || node.type === "replace" || node.type === "manner") continue;
    const { from, to } = statements[number]!;
    const ids: ReadonlySet<string> = statementBodyIds(entry);
    for (const body of limited) {
      if (ids.has(body.id) === false) continue;
      if (body.from !== 0) addDuration(reading, null, body.from, from, 0);
      if (body.to !== 1 && isUnsurePass(open, address) === false) addDuration(reading, null, to, body.to, 0);
    }
  }

  function boundChoice(choice: IReadingEntry, { at }: IAutoMovieStagingChoice): void {
    const { address, segments, moment } = choice;
    const begin: number = findMoment(reading, choice, at, [...segments, "at"]);
    addDuration(reading, address, begin, moment, 0);
    for (const inner of entries) {
      if (inner.number < 0 || isWithin(inner, choice) === false) continue;
      const { from, to } = statements[inner.number]!;
      // A condition may ask about what was before, and a manner changes nothing by itself.
      if (inner.node.type !== "condition" && inner.node.type !== "manner") addDuration(reading, address, begin, from, 0);
      addDuration(reading, address, to, moment, 0);
    }
  }
}
