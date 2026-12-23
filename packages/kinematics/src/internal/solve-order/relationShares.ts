import type {
  IAutoMovieResolvedPhase,
  IAutoMovieResolvedSchedule,
  IAutoMovieResolvedStaging,
} from "@automovie/interface";

import type { IRelationShareRow } from "./IRelationShareRow";
import { findRootWays } from "./findRootWays";
import { readLeads } from "./readLeads";
import { settleLeaders } from "./settleLeaders";

/**
 * Tell for each relation of one phase the share of `a` in the place of `b`.
 *
 * Where a body goes from one leader to the next, the lead goes over between the begin of
 * the later relation and the end of the earlier one. It rests on names and seconds
 * alone, so everybody who asks for this phase gets the same leaders.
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
  const endOf = (moment: number): number => (seconds[moment]! <= seconds[1]! ? seconds[moment]! : seconds[1]!);
  const still: boolean = interval.start === interval.end;
  const meanwhile: number[] = staging.statements.flatMap(({ from, to }, index): readonly number[] => {
    if (from < 0) return [];
    const begins: boolean = still ? seconds[from]! <= interval.end : seconds[from]! < interval.end;
    const ends: boolean = still ? endOf(to) >= interval.start : endOf(to) > interval.start;
    return begins && ends ? [index] : [];
  });
  const spanOf = (group: readonly number[]): { readonly from: number; readonly to: number } => ({
    from: group.map((one: number): number => staging.statements[one]!.from)
      .reduce((a: number, b: number): number => (seconds[b]! < seconds[a]! ? b : a)),
    to: group.map((one: number): number => staging.statements[one]!.to)
      .reduce((a: number, b: number): number => (endOf(b) > endOf(a) ? b : a)),
  });
  return settleLeaders(staging, readLeads(staging, relations, findRootWays(staging, meanwhile)), (one, other) => {
    const [a, b] = [spanOf(one), spanOf(other)];
    if (seconds[a.from]! < seconds[b.from]! && endOf(a.to) < endOf(b.to)) return { from: b.from, to: a.to, later: other };
    if (seconds[b.from]! < seconds[a.from]! && endOf(b.to) < endOf(a.to)) return { from: a.from, to: b.to, later: one };
    return null;
  });
}
