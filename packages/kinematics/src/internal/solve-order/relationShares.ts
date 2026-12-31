import type {
  IAutoMovieResolvedPhase,
  IAutoMovieResolvedSchedule,
  IAutoMovieResolvedStaging,
  IAutoMovieResolvedStatement,
} from "@automovie/interface";

import type { ILeadGroup } from "./ILeadGroup";
import type { ILeadSpan } from "./ILeadSpan";
import type { IRelationShareRow } from "./IRelationShareRow";
import { findRootWays } from "./findRootWays";
import { followLeads } from "./followLeads";
import { frameBodies } from "./frameBodies";
import { holdOf } from "./holdOf";
import { nameLeadingLink } from "./nameLeadingLink";
import { readLeads } from "./readLeads";
import { settleLeaders } from "./settleLeaders";

/**
 * Tell for each relation of one phase the share of `a` in the place of `b`.
 *
 * Where a body goes from one leader to the next, the lead goes over between the begin of
 * the later relation and the end of the earlier one, for any number of leaders. A link that
 * goes from one contact with the body to another without letting go is one leader for the
 * whole time. It rests on names and seconds alone, so everybody who asks for this phase gets
 * the same leaders.
 *
 * @param phase Number of the phase.
 */
export function relationShares(
  staging: IAutoMovieResolvedStaging,
  schedule: IAutoMovieResolvedSchedule,
  phase: number,
): readonly IRelationShareRow[] {
  const { seconds } = schedule;
  const { relations, interval }: IAutoMovieResolvedPhase = schedule.phases[phase]!;
  /** An end that never comes is that of the staging. */
  const endOf = (moment: number): number => (seconds[moment]! <= seconds[1]!
    ? seconds[moment]!
    : seconds[1]!);
  /** The moment at which a statement ends, which is the first that calls it off. */
  const lastOf = ({ to, cuts }: IAutoMovieResolvedStatement): number =>
    cuts.reduce(
      (last: number, cut: number): number => (seconds[cut]! < endOf(last)
        ? cut
        : last),
      to,
    );
  const still: boolean = interval.start === interval.end;
  const meanwhile: number[] = staging.statements.flatMap(
    (statement, index): readonly number[] => {
      const { from }: IAutoMovieResolvedStatement = statement;
      if (from < 0) return [];
      const to: number = lastOf(statement);
      const begins: boolean = still
        ? seconds[from]! <= interval.end
        : seconds[from]! < interval.end;
      const ends: boolean = still
        ? endOf(to) >= interval.start
        : endOf(to) > interval.start;
      return begins && ends ? [index] : [];
    },
  );
  const spanOfHold = (statement: IAutoMovieResolvedStatement): ILeadSpan => {
    const to: number = lastOf(statement);
    return {
      from: statement.from,
      to,
      begin: seconds[statement.from]!,
      end: endOf(to),
    };
  };
  let byLeader: Map<string, ILeadSpan[]> | undefined;
  const indexLeaders = (): Map<string, ILeadSpan[]> => {
    const map: Map<string, ILeadSpan[]> = new Map();
    for (let number: number = 0; number < staging.statements.length; ++number) {
      const one: IAutoMovieResolvedStatement = staging.statements[number]!;
      if (
        one.statement.type !== "relation" ||
        one.from < 0 ||
        one.statement.lead !== undefined
      )
        continue;
      const span: ILeadSpan = spanOfHold(one);
      for (const [leader, follower] of [[0, 1], [1, 0]] as const) {
        const led: readonly number[] = frameBodies(one.frames[follower]!);
        if (led.length !== 1) continue;
        const link: string | null = nameLeadingLink(one.frames[leader]!);
        if (link === null) continue;
        const body: number = led[0]!;
        const whole: boolean = holdOf(one, body) !== null;
        const key: string = `${body}/${whole ? 1 : 0}/${link}`;
        let list = map.get(key);
        if (list === undefined) {
          list = [];
          map.set(key, list);
        }
        list.push(span);
      }
    }
    for (const list of map.values())
      if (list.length > 1) list.sort((a, b) => a.begin - b.begin);
    return map;
  };
  const spanOf = ({ relations: own, link, body }: ILeadGroup): ILeadSpan => {
    // A surface or an open turn stops leading when a whole frame takes over.
    // Stated leads never enter the division among inferred leaders.
    const whole = own.some(
      (number) => holdOf(staging.statements[number]!, body) !== null,
    );
    const alike: ILeadSpan[] = own.map((number) => spanOfHold(staging.statements[number]!));
    if (link !== null) {
      byLeader ??= indexLeaders();
      const extra = byLeader.get(`${body}/${whole ? 1 : 0}/${link}`);
      if (extra !== undefined)
        for (let i: number = 0; i < extra.length; ++i) alike.push(extra[i]!);
    }
    const span: ILeadSpan = spanOfHold(staging.statements[own[0]!]!);
    if (alike.length <= 1) return span;
    alike.sort((a, b) => a.begin - b.begin);
    // Sweep merged connected intervals in O(K) instead of fixed-point O(K^2).
    let merged: ILeadSpan = alike[0]!;
    for (let i: number = 1; i < alike.length; ++i) {
      const next: ILeadSpan = alike[i]!;
      if (next.begin <= merged.end) {
        if (next.end > merged.end)
          merged = { from: merged.from, begin: merged.begin, to: next.to, end: next.end };
      } else {
        if (merged.begin <= span.end && merged.end >= span.begin) return merged;
        merged = next;
      }
    }
    return merged.begin <= span.end && merged.end >= span.begin ? merged : span;
  };
  return settleLeaders(
    staging,
    readLeads(staging, relations, findRootWays(staging, meanwhile)),
    (groups) => followLeads(groups.map(spanOf)),
  );
}
