import type {
  AutoMovieStagingFindingKind,
  IAutoMovieCompilerRegistry,
  IAutoMovieResolvedBody,
  IAutoMovieResolvedStaging,
  IAutoMovieResolvedStatement,
} from "@automovie/interface";

import { sayAddress } from "../moment-times/sayAddress";
import { saySeconds } from "../moment-times/saySeconds";
import type { IGroupSpan } from "./IGroupSpan";
import type { IMomentGroups } from "./IMomentGroups";
import { cutFinding } from "./cutFinding";
import { groupSpan } from "./groupSpan";

/**
 * One finding for each interval that no phase could hold.
 *
 * In a staging whose end is its begin all intervals are without length, and none is
 * refused for it.
 */
export function checkIntervals(
  { staging, bodies, statements }: IAutoMovieResolvedStaging,
  groups: IMomentGroups,
  seconds: Float64Array,
): readonly IAutoMovieCompilerRegistry.IRelative<AutoMovieStagingFindingKind>[] {
  if (groups.names.length === 1) return [];
  const errors: IAutoMovieCompilerRegistry.IRelative<AutoMovieStagingFindingKind>[] = [];
  const check = (name: string, interval: { readonly from: number; readonly to: number }): void => {
    const span: IGroupSpan | null = groupSpan(groups, interval);
    if (span === null || span.single || span.to > span.from) return;
    const [from, to]: readonly number[] = [seconds[interval.from], seconds[interval.to]];
    errors.push(cutFinding({
      kind: "conflict",
      value: to - from,
      expected: `At least ${saySeconds(staging.tolerance.time)} from its begin to its end`,
      reason: to < from
        ? `${name} begins at ${saySeconds(from)} and ends at ${saySeconds(to)}, which is earlier.`
        : `${name} lasts ${saySeconds(to - from)} from ${saySeconds(from)}, less than the tolerance of time.`,
      fix: "Bring both moments into order, or state a bound between them.",
    }));
  };
  bodies.forEach((body: IAutoMovieResolvedBody): void => check(`The time in which body "${body.id}" exists`, body));
  statements.forEach((statement: IAutoMovieResolvedStatement): void => check(sayAddress(statement.address), statement));
  return errors;
}
