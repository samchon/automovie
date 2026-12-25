import type { IAutoMovieResolvedStatement } from "@automovie/interface";

import type { IGroupSpan } from "./IGroupSpan";
import { statementNeeds } from "./statementNeeds";

/** Kinds of statements that can move a body without a relation. */
const MOVERS: ReadonlySet<IAutoMovieResolvedStatement["statement"]["type"]> = new Set(
  ["base", "goal", "path", "keys", "influence", "addition"],
);

/** Whether a statement moves a body from one group up to, but not in, another. */
export function isMovedWithin(
  one: IAutoMovieResolvedStatement,
  span: IGroupSpan | null,
  body: number,
  from: number,
  to: number,
): boolean {
  if (span === null || !MOVERS.has(one.statement.type)) return false;
  if (span.from >= to || (span.single ? span.from < from : span.to <= from))
    return false;
  return (
    statementNeeds(one).some(([named]: readonly [number, number]): boolean => named === body) ||
    one.sets.some(({ parts }): boolean => parts.some((part): boolean => part.body === body))
  );
}
