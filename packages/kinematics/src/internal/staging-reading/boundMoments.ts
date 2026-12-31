import type {
  IAutoMovieResolvedBody,
  IAutoMovieResolvedStatement,
  IAutoMovieStagingAddress,
} from "@automovie/interface";

import type { IReading } from "./IReading";
import type { IReadingEntry } from "./IReadingEntry";
import type { IReadingScope } from "./IReadingScope";
import { addDuration } from "./addDuration";
import { choiceMoment } from "./choiceMoment";
import { prepareUnsurePass } from "./prepareUnsurePass";
import { statementBodyIds } from "./statementBodyIds";
import { tieMoments } from "./tieMoments";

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
  const isUnsure = prepareUnsurePass(entries);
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
      isUnsure(moments[moment]!.statement) === false
    )
      addDuration(reading, null, moment, 1, 0);
  }
  // A body whose change nobody has taken yet begins at the end. It has no time that could bound anything.
  const presentById: Map<string, IAutoMovieResolvedBody> = new Map();
  const limitedById: Map<string, IAutoMovieResolvedBody> = new Map();
  for (let i: number = 0; i < bodies.length; ++i) {
    const body: IAutoMovieResolvedBody = bodies[i]!;
    if (body.from === 1) continue;
    const { from, to } = body;
    addDuration(reading, null, from, to, from === 0 && to === 1 ? 0 : reading.staging.tolerance.time);
    for (const fit of body.fittings ?? []) {
      const carrier = bodies[fit.carrier]!;
      addDuration(reading, null, fit.from, fit.to, fit.closes ?? 0);
      for (const owner of [body, carrier]) {
        if (owner.from !== 0) addDuration(reading, null, owner.from, fit.from, 0);
        if (owner.to !== 1) addDuration(reading, null, fit.to, owner.to, 0);
      }
    }
    const id: string = body.id;
    presentById.set(id, body);
    if (from !== 0 || to !== 1) limitedById.set(id, body);
  }
  const isOneMoment = tieMoments(reading);
  for (const entry of entries) {
    const { node, number, address } = entry;
    if (node.type === "choice") boundChoice(entry);
    if (node.type === "goal" && node.approach?.from === undefined)
      boundArrival(entry);
    if (
      number < 0 ||
      limitedById.size === 0 ||
      node.type === "replace" ||
      node.type === "set" ||
      node.type === "manner"
    )
      continue;
    const { from, to } = statements[number]!;
    const ids: ReadonlySet<string> = statementBodyIds(entry);
    let unsure: boolean | undefined;
    for (const id of ids) {
      const body: IAutoMovieResolvedBody | undefined = limitedById.get(id);
      if (body === undefined) continue;
      if (body.from !== 0) addDuration(reading, null, body.from, from, 0);
      if (body.to !== 1) {
        if (unsure === undefined) unsure = isUnsure(address);
        if (unsure === false) addDuration(reading, null, to, body.to, 0);
      }
    }
  }

  function boundArrival(entry: IReadingEntry): void {
    const { from }: IAutoMovieResolvedStatement = statements[entry.number]!;
    const ids: ReadonlySet<string> = statementBodyIds(entry);
    const begins: Set<number> = new Set<number>();
    for (const id of ids) {
      const body: IAutoMovieResolvedBody | undefined = presentById.get(id);
      if (body !== undefined) begins.add(body.from);
    }
    // What is there from the begin of the staging has moved to a body that comes later.
    for (const begin of begins.has(0) ? [0] : begins)
      if (isOneMoment(begin, from) === false)
        addDuration(reading, entry.address, begin, from, reading.staging.tolerance.time);
  }

  function boundChoice(choice: IReadingEntry): void {
    const { address, moment } = choice;
    const begin: number = choiceMoment(reading, choice);
    addDuration(reading, address, begin, moment, 0);
    walkInside(choice.inside, address, begin, moment);
  }

  function walkInside(
    scopes: readonly IReadingScope[],
    address: IAutoMovieStagingAddress,
    begin: number,
    moment: number,
  ): void {
    for (let i: number = 0; i < scopes.length; ++i) {
      for (const inner of scopes[i]!.entries.values()) {
        for (const { number } of inner.part?.whole.entries ?? [inner]) {
          if (number < 0) continue;
          const { from, to } = statements[number]!;
          // A condition may ask about what was before, and a manner changes nothing by itself.
          if (inner.node.type !== "condition" && inner.node.type !== "manner")
            addDuration(reading, address, begin, from, 0);
          addDuration(reading, address, to, moment, 0);
        }
        if (inner.inside.length > 0)
          walkInside(inner.inside, address, begin, moment);
      }
    }
  }
}
