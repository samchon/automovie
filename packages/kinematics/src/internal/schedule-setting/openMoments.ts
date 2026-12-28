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
  return {
    readers: listReaders(staging),
    moments: staging.moments,
    events: [
      ...staging.statements.flatMap(({ statement, from }) => (statement.type === "instant" && statement.at?.type === "event" ? [from] : [])),
      ...staging.choices.map(({ moment }) => moment),
    ].map((moment) => ({ moment, second: null })),
    cuts: staging.statements.flatMap((resolved, number, statements) => {
      const { cuts, from, to } = resolved;
      if (from === -1) return [];
      const approach = approachOf(resolved);
      const begins: number | undefined =
        approach !== null && approach.from !== null && approach.from !== from
          ? approach.from
          : undefined;
      const begun: number | null = lastBegin(statements, number);
      return Array.from(cuts).flatMap((moment): readonly AutoMovieKinematicsMomentTimes.ICut[] => [
        // The last part owns the end of the whole relation, which comes with the call from the
        // first part on, even where the last one has not begun and does not happen.
        ...(begun === null ? [] : [{ moment, from: begun, to }]),
        {
          moment,
          from,
          to: begun === null ? to : from,
          ...(begins === undefined ? {} : { begins }),
        },
      ]);
    }),
  };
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
