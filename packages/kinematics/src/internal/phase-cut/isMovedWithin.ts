import type { IAutoMovieResolvedStatement } from "@automovie/interface";

import type { IGroupSpan } from "./IGroupSpan";
import { statementNeeds } from "./statementNeeds";

/** Kinds of statements that can move a body without a relation. */
const MOVERS: ReadonlySet<IAutoMovieResolvedStatement["statement"]["type"]> = new Set(
  ["base", "goal", "path", "keys", "influence", "addition"],
);

/**
 * Test successive gaps of each body in time order, including their first group and excluding their last.
 * A statement can read a frame held at an earlier moment without moving its body now.
 */
export function isMovedWithin(
  statements: readonly IAutoMovieResolvedStatement[],
  spans: readonly (IGroupSpan | null)[],
): (body: number, from: number, to: number) => boolean {
  const byBody = new Map<number, { moves: IGroupSpan[]; next: number }>();
  for (const [index, one] of statements.entries()) {
    const span = spans[index];
    if (!span || !MOVERS.has(one.statement.type)) continue;
    const bodies = new Set<number>();
    for (const [body, moment] of statementNeeds(one))
      if (moment < 0) bodies.add(body);
    for (const { parts } of one.sets)
      for (const { body } of parts) bodies.add(body);
    for (const body of bodies) {
      const known = byBody.get(body);
      if (known) known.moves.push(span);
      else byBody.set(body, { moves: [span], next: 0 });
    }
  }
  for (const { moves } of byBody.values())
    moves.sort((a, b) => a.from - b.from);
  return (body, from, to) => {
    const row = byBody.get(body);
    if (!row) return false;
    while (row.next < row.moves.length) {
      const span = row.moves[row.next]!;
      if (span.from >= to) return false;
      if (span.single ? span.from >= from : span.to > from) return true;
      ++row.next;
    }
    return false;
  };
}
