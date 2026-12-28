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
import { isWithoutLength } from "./isWithoutLength";

/**
 * One finding for each interval that no phase can hold.
 *
 * What lies outside of the staging is told by its moments.
 */
export function checkIntervals(
  { staging, bodies, statements }: IAutoMovieResolvedStaging,
  groups: IMomentGroups,
  seconds: Float64Array,
  bodySpans?: readonly (IGroupSpan | null)[],
  statementSpans?: readonly (IGroupSpan | null)[],
): readonly IAutoMovieCompilerRegistry.IRelative<AutoMovieStagingFindingKind>[] {
  const errors: IAutoMovieCompilerRegistry.IRelative<AutoMovieStagingFindingKind>[] = [];
  const check = (
    name: string,
    interval: { readonly from: number; readonly to: number },
    known?: IGroupSpan | null,
  ): void => {
    const span: IGroupSpan | null = known !== undefined
      ? known
      : groupSpan(groups, interval);
    if (span === null || !isWithoutLength(groups, span)) return;
    const [from, to]: readonly number[] = [
      seconds[interval.from],
      seconds[interval.to],
    ];
    errors.push(cutFinding({
      kind: "conflict",
      value: to - from,
      expected: `At least ${saySeconds(staging.tolerance.time)} from its begin to its end`,
      reason: to < from
        ? `${name} begins at ${saySeconds(from)} and ends at ${saySeconds(to)}, which is earlier. It is left out.`
        : `${name} lasts ${saySeconds(to - from)} from ${saySeconds(from)}, less than the tolerance of time. It is left out.`,
      fix: "Bring both moments into order, or state a bound between them.",
    }));
  };
  bodies.forEach((body: IAutoMovieResolvedBody, index: number): void =>
    check(`The time in which body "${body.id}" exists`, body, bodySpans?.[index]),
  );
  statements.forEach((statement: IAutoMovieResolvedStatement, index: number): void =>
    check(sayAddress(statement.address), statement, statementSpans?.[index]),
  );
  return errors;
}
