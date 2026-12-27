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
import { holdOf as wholeHold } from "./holdOf";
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
  const holdOf = (statement: IAutoMovieResolvedStatement): ILeadSpan => {
    const to: number = lastOf(statement);
    return {
      from: statement.from,
      to,
      begin: seconds[statement.from]!,
      end: endOf(to),
    };
  };
  const spanOf = ({ relations: own, link, body }: ILeadGroup): ILeadSpan => {
    // A surface or an open turn stops leading when a whole frame takes over.
    // Stated leads never enter the division among inferred leaders.
    const whole = own.some(
      (number) => wholeHold(staging.statements[number]!, body) !== null,
    );
    const alike: readonly ILeadSpan[] = staging.statements
      .filter((one, number): boolean => own.includes(number) || (link !== null && one.statement.type === "relation" && one.from >= 0
        && one.statement.lead === undefined && (wholeHold(one, body) !== null) === whole
        && ([[0, 1], [1, 0]] as const).some(([leader, follower]): boolean => {
          const led: readonly number[] = frameBodies(one.frames[follower]!);
          return nameLeadingLink(one.frames[leader]!) === link && led.length === 1 && led[0] === body;
        })))
      .map(holdOf);
    let span: ILeadSpan = holdOf(staging.statements[own[0]!]!);
    for (let grows: boolean = true; grows;) {
      grows = false;
      for (const { from, to, begin, end } of alike) {
        if (
          begin <= span.end &&
          end >= span.begin &&
          (begin < span.begin ||
          end > span.end)
        ) {
          grows = true;
          span = {
            ...(begin < span.begin ? { from, begin } : { from: span.from, begin: span.begin }),
            ...(end > span.end ? { to, end } : { to: span.to, end: span.end }),
          };
        }
      }
    }
    return span;
  };
  return settleLeaders(
    staging,
    readLeads(staging, relations, findRootWays(staging, meanwhile)),
    (groups) => followLeads(groups.map(spanOf)),
  );
}
