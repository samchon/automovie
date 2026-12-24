import type {
  IAutoMovieResolvedBody,
  IAutoMovieResolvedStatement,
} from "@automovie/interface";

import type { IReading } from "./IReading";
import type { IReadingEntry } from "./IReadingEntry";
import { addDuration } from "./addDuration";
import { choiceMoment } from "./choiceMoment";
import { isUnsurePass } from "./isUnsurePass";
import { isWithin } from "./isWithin";
import { statementBodyIds } from "./statementBodyIds";

/**
 * Write the bounds that follow from the staging as a whole: every moment lies between its
 * begin and its end, every statement in the time in which its bodies exist, and what a
 * choice causes between the choice and its end. A wish that names no begin of its approach
 * is met later than its bodies begin, else its movement would take no time.
 *
 * A later pass of a cycle until a moment may never run. So nothing asks for its place before
 * an end.
 */
export function boundMoments(
  reading: IReading,
  bodies: readonly IAutoMovieResolvedBody[],
  statements: readonly IAutoMovieResolvedStatement[],
  end: number,
): void {
  const { entries, moments } = reading;
  const open: readonly IReadingEntry[] = entries.filter(
    (entry): boolean => entry.node.type === "cycle" && entry.open,
  );
  // The pass behind the last one of a cycle only measures the share of a member that is late.
  const beside: ReadonlySet<number> = new Set(
    entries.flatMap(({ cycle }): readonly number[] =>
      cycle !== null && cycle.phase > 0 ? cycle.begins.slice(-1) : [],
    ),
  );
  if (end !== 1) addDuration(reading, null, end, 1, 0, 0);
  addDuration(reading, null, 0, 1, 0);
  for (let moment: number = 2; moment < moments.length; ++moment) {
    addDuration(reading, null, 0, moment, 0);
    if (
      beside.has(moment) === false &&
      isUnsurePass(open, moments[moment]!.statement) === false
    )
      addDuration(reading, null, moment, 1, 0);
  }
  // A body whose change nobody has taken yet begins at the end. It has no time that could bound anything.
  const present: readonly IAutoMovieResolvedBody[] = bodies.filter(
    ({ from }): boolean => from !== 1,
  );
  for (const { from, to } of present)
    addDuration(reading, null, from, to, from === 0 && to === 1 ? 0 : reading.staging.tolerance.time);
  const limited: readonly IAutoMovieResolvedBody[] = present.filter(
    ({ from, to }): boolean => from !== 0 || to !== 1,
  );
  for (const entry of entries) {
    const { node, number, address } = entry;
    if (node.type === "choice") boundChoice(entry);
    if (node.type === "goal" && node.approach?.from === undefined)
      boundArrival(entry);
    if (
      number < 0 ||
      limited.length === 0 ||
      node.type === "replace" ||
      node.type === "manner"
    )
      continue;
    const { from, to } = statements[number]!;
    const ids: ReadonlySet<string> = statementBodyIds(entry);
    for (const body of limited) {
      if (ids.has(body.id) === false) continue;
      if (body.from !== 0) addDuration(reading, null, body.from, from, 0);
      if (body.to !== 1 && isUnsurePass(open, address) === false)
        addDuration(reading, null, to, body.to, 0);
    }
  }

  function boundArrival(entry: IReadingEntry): void {
    const { from }: IAutoMovieResolvedStatement = statements[entry.number]!;
    const ids: ReadonlySet<string> = statementBodyIds(entry);
    const begins: ReadonlySet<number> = new Set(
      present.flatMap((body): readonly number[] => (ids.has(body.id)
        ? [body.from]
        : [])),
    );
    // What is there from the begin of the staging has moved to a body that comes later.
    for (const begin of begins.has(0) ? [0] : begins)
      if (isOneMoment(begin, from) === false)
        addDuration(reading, entry.address, begin, from, reading.staging.tolerance.time);
  }

  /** Whether two moments are one by their names or by their stated seconds. */
  function isOneMoment(first: number, other: number): boolean {
    const [one, two] = [
      reading.named.get(first) ?? first,
      reading.named.get(other) ?? other,
    ];
    const second: number | null = secondOf(one);
    return one === two || (second !== null && second === secondOf(two));
  }

  function secondOf(moment: number): number | null {
    return moment === 0 ? 0 : moments[moment]!.second;
  }

  function boundChoice(choice: IReadingEntry): void {
    const { address, moment } = choice;
    const begin: number = choiceMoment(reading, choice);
    addDuration(reading, address, begin, moment, 0);
    for (const inner of entries) {
      if (inner.number < 0 || isWithin(inner, choice) === false) continue;
      const { from, to } = statements[inner.number]!;
      // A condition may ask about what was before, and a manner changes nothing by itself.
      if (inner.node.type !== "condition" && inner.node.type !== "manner")
        addDuration(reading, address, begin, from, 0);
      addDuration(reading, address, to, moment, 0);
    }
  }
}
