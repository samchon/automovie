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
import { holdingSpan } from "./holdingSpan";
import { isWithoutLength } from "./isWithoutLength";
import { statementNeeds } from "./statementNeeds";

/**
 * One finding for each body that a statement needs while it does not exist.
 *
 * A body whose own time has no length is told once, by that time.
 */
export function checkLifetimes(
  { bodies, statements }: IAutoMovieResolvedStaging,
  groups: IMomentGroups,
): readonly IAutoMovieCompilerRegistry.IRelative<AutoMovieStagingFindingKind>[] {
  const lives: readonly (IGroupSpan | null)[] = bodies.map(
    (body: IAutoMovieResolvedBody): IGroupSpan | null => groupSpan(groups, body),
  );
  return statements.flatMap((statement: IAutoMovieResolvedStatement) => {
    const span: IGroupSpan | null = holdingSpan(groups, statement);
    if (span === null || statement.from < 0) return [];
    const absent: Set<number> = new Set();
    for (const [body, moment] of statementNeeds(statement)) {
      const life: IGroupSpan | null = lives[body];
      if (life !== null && isWithoutLength(groups, life)) continue;
      const [from, to]: readonly number[] = moment < 0 ? [span.from, span.to] : [groups.of[moment], groups.of[moment]];
      if (from >= 0 && (life === null || from < life.from || to > life.to))
        absent.add(body);
    }
    return [...absent].map((body: number) => {
      const life: IGroupSpan | null = lives[body];
      return cutFinding({
        kind: "missing",
        value: bodies[body].id,
        expected: "Bodies that exist while the statement needs them",
        reason: `${sayAddress(statement.address)} needs body "${bodies[body].id}" from ${saySeconds(groups.seconds[span.from])} to ${saySeconds(groups.seconds[span.to])}. ${
          life === null
            ? "It never begins to exist."
            : `It exists from ${saySeconds(groups.seconds[life.from])} to ${saySeconds(groups.seconds[life.to])}.`}`,
        fix: "End the statement earlier or begin it later, or let the body exist longer.",
      });
    });
  });
}
