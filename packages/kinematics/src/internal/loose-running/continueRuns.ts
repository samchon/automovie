import type { ILooseCourse } from "./ILooseCourse";
import type { ILooseRequest } from "./ILooseRequest";
import type { ILooseRun } from "./ILooseRun";

/**
 * Find the run from which a request goes on, or `null` when nothing of it has moved before.
 *
 * Things that were run apart until then can be run together from there on, and the other way round.
 * Then each brings its own state, and what a run remembers of its touches is left out, because that
 * belongs to one set of things alone.
 *
 * @param loose What has moved by itself so far, by `IOpenedLeg`.
 * @param second The second at which the leg begins.
 */
export function continueRuns(
  loose: readonly Pick<ILooseCourse, "runs">[],
  { members }: Pick<ILooseRequest, "members">,
  second: number,
): ILooseRun | null {
  const askedByBody: Map<number, Set<number | null>> = new Map();
  for (const { part } of members) {
    let set = askedByBody.get(part.body);
    if (set === undefined) {
      set = new Set();
      askedByBody.set(part.body, set);
    }
    set.add(part.loose);
  }
  const isAsked = ({ part }: ILooseRun["end"][number]): boolean =>
    askedByBody.get(part.body)?.has(part.loose) ?? false;
  const last: readonly ILooseRun[] = loose
    .flatMap(({ runs }) => runs.slice(-1))
    .filter(({ interval, end }) => interval.end === second && end.some(isAsked));
  if (last.length === 0) return null;
  if (last.length === 1 && last[0]!.end.every(isAsked)) return last[0]!;
  return {
    interval: {
      start: Math.max(...last.map(({ interval }) => interval.start)),
      end: second,
    },
    pieces: [],
    loose: [],
    loads: [],
    events: [],
    end: last.flatMap(({ end }) => end.filter(isAsked)),
    fits: "",
    parted: [...new Set(last.flatMap(({ parted }) => parted))],
    kept: last.flatMap(({ kept }) => kept),
  };
}
