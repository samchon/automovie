import type {
  IAutoMovieResolvedStaging,
  IAutoMovieResolvedStatement,
} from "@automovie/interface";

import type { AutoMovieKinematicsMomentTimes } from "../../services/AutoMovieKinematicsMomentTimes";
import { approachOf } from "../target-solving/approachOf";

/**
 * The moments of a staging, with those that are not decided yet and those that call something off.
 *
 * No event and no choice is judged yet, so their moments never come.
 */
export function openMoments(
  staging: IAutoMovieResolvedStaging,
): Pick<AutoMovieKinematicsMomentTimes.IProps, "moments" | "events" | "cuts" | "readers"> {
  const events: { moment: number; second: null }[] = [];
  const cuts: AutoMovieKinematicsMomentTimes.ICut[] = [];
  for (const [number, resolved] of staging.statements.entries()) {
    const { statement, from, to } = resolved;
    if (statement.type === "instant") {
      // A declared clock names the planned time even after the work that
      // reads it is called off. Only an event still has to happen.
      if (statement.at?.type !== "event") continue;
      events.push({ moment: from, second: null });
    }
    if (from === -1 || !resolved.cuts.length) continue;
    const approach = approachOf(resolved);
    // An implicit approach can already be moving at the cut. Only the
    // pose solve knows the last wish on each coordinate, so keep the
    // uncut plan from the earliest possible start. This sets no pace.
    const start = approach?.from ?? (
      statement.type === "goal" ||
      (statement.type === "relation" && !resolved.continues &&
        (approach !== null || resolved.bodies.some((body) => {
          const one = staging.bodies[body]!;
          return !one.fixed || one.rig.coordinates.length > 0;
        })))
        ? 0
        : undefined
    );
    const begins = start === from ? undefined : start;
    const begun = lastBegin(staging.statements, number);
    for (const moment of resolved.cuts) {
      if (begun !== null) cuts.push({ moment, from: begun, to });
      cuts.push({ moment, from, to: begun === null ? to : from, ...(begins === undefined ? {} : { begins }) });
    }
  }
  for (const { moment } of staging.choices) events.push({ moment, second: null });
  return { readers: listReaders(staging), moments: staging.moments, events, cuts };
}

/** The first moment of the relation whose last part this statement is, `null` for any other one. */
function lastBegin(
  statements: readonly IAutoMovieResolvedStatement[],
  number: number,
): number | null {
  if (!statements[number]!.continues || statements[number + 1]?.continues) return null;
  let first: number = number;
  while (statements[first]!.continues) --first;
  const { from }: IAutoMovieResolvedStatement = statements[first]!;
  return from < 0 ? null : from;
}

/**
 * Who names which moments.
 *
 * An instant names the ones it is counted from only for whoever names itself, so it asks for none
 * of them. The bodies, the choices and the stated end of the staging are never called off. Without
 * a stated end the staging lasts to its last moment, which hurries none, so nobody is listed.
 */
function listReaders(
  { staging, moments, durations, bodies, statements, choices }: IAutoMovieResolvedStaging,
): readonly AutoMovieKinematicsMomentTimes.IReader[] {
  if (staging.end === undefined) return [];
  // The groups of an open choice add moments that this staging does not have yet.
  const isHere = (moment: number): boolean => moment >= 0 &&
    moment < moments.length;
  const readerOf = (
    { statement, from, to, moments: named, cuts }: IAutoMovieResolvedStatement,
  ): AutoMovieKinematicsMomentTimes.IReader => ({
    moments: statement.type === "instant"
      ? []
      : [from, to, ...named].filter(isHere),
    cuts: Array.from(cuts).filter(isHere),
  });
  const kept: readonly number[] = [
    ...bodies.flatMap(({ from, to }) => [from, to]),
    ...choices.flatMap(({ moment, end }) => [moment, end]),
    ...durations.flatMap(({ from, to, most }) => (to === 1 && most === 0 ? [from] : [])),
  ];
  return [
    { moments: kept.filter(isHere), cuts: [] },
    ...statements.map(readerOf),
    ...choices.flatMap(({ when, groups }) => [...when.filter((one) => one !== null), ...groups.flat()].map(readerOf)),
  ];
}
