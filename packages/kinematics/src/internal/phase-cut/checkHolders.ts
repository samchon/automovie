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
import { frameNeeds } from "./frameNeeds";
import { holdingSpan } from "./holdingSpan";
import { isMovedWithin } from "./isMovedWithin";

/**
 * One finding for each time in which nothing holds a body between two relations although
 * no fall is meant.
 *
 * It concerns a body that is not fixed and has no coordinate, because it cannot move
 * itself. The fall is meant when a relation that ends it states how it begins, or when
 * something else moves the body meanwhile.
 */
export function checkHolders(
  { bodies, statements }: IAutoMovieResolvedStaging,
  groups: IMomentGroups,
): readonly IAutoMovieCompilerRegistry.IRelative<AutoMovieStagingFindingKind>[] {
  const spans: readonly (IGroupSpan | null)[] = statements.map(
    (statement: IAutoMovieResolvedStatement): IGroupSpan | null =>
      holdingSpan(groups, statement),
  );
  const holders: readonly (readonly [statement: number, span: IGroupSpan])[][] = bodies.map(
    () => [],
  );
  statements.forEach(
    (
      { statement, frames }: IAutoMovieResolvedStatement,
      index: number,
    ): void => {
      const span: IGroupSpan | null = spans[index];
      if (statement.type !== "relation" || span === null) return;
      const held: Set<number> = new Set(
        frames.flatMap((frame) => frameNeeds(frame)).filter(([, moment]) => moment < 0).map(
          ([body]) => body,
        ),
      );
      for (const body of held) holders[body].push([index, span]);
    },
  );
  return bodies.flatMap((
    { id, fixed, rig }: IAutoMovieResolvedBody,
    body: number,
  ) => {
    if (fixed || rig.coordinates.length > 0) return [];
    const errors: IAutoMovieCompilerRegistry.IRelative<AutoMovieStagingFindingKind>[] = [];
    const order = holders[body].sort(([a, one], [b, other]): number => one.from - other.from || a - b);
    let last: readonly [statement: number, span: IGroupSpan] | null = null;
    for (const next of order) {
      const [index, { from }]: readonly [number, IGroupSpan] = next;
      if (last !== null && from > last[1].to) {
        const [before, { to }]: readonly [number, IGroupSpan] = last;
        const meant: boolean =
          order.some(([one, span]): boolean => {
            const { statement } = statements[one];
            return span.from === from && statement.type === "relation" && statement.begin !== undefined;
          }) || statements.some((one, at): boolean => isMovedWithin(one, spans[at], body, to, from));
        if (!meant)
          errors.push(cutFinding({
            kind: "missing",
            value: groups.seconds[from] - groups.seconds[to],
            expected: "A common moment of both relations, or how the next one begins",
            reason: `Nothing holds body "${id}" for ${saySeconds(groups.seconds[from] - groups.seconds[to])} between ${sayAddress(statements[before].address)} and ${sayAddress(statements[index].address)}.`,
            fix: "Let both relations share a moment, or state how the next one begins when the fall is meant.",
          }));
      }
      if (last === null || next[1].to > last[1].to) last = next;
    }
    return errors;
  });
}
