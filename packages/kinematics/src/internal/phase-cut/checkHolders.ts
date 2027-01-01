import type {
  AutoMovieStagingFindingKind,
  IAutoMovieCompilerRegistry,
  IAutoMovieResolvedBody,
  IAutoMovieResolvedStaging,
  IAutoMovieResolvedStatement,
} from "@automovie/interface";

import type { AutoMovieKinematicsPhaseCut } from "../../services/AutoMovieKinematicsPhaseCut";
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
 * itself. The fall is meant when a relation states how it begins, when something
 * moves the body meanwhile, or when the same attachment releases and retakes it.
 */
export function checkHolders(
  { bodies, statements }: IAutoMovieResolvedStaging,
  groups: IMomentGroups,
  holdingStatementSpans?: readonly (IGroupSpan | null)[],
  frameNeedsByStatement?: readonly (
    | readonly (readonly [body: number, moment: number])[]
    | undefined
  )[],
  attachments?: ReadonlyMap<string, AutoMovieKinematicsPhaseCut.IAttachmentPair | undefined>,
): readonly IAutoMovieCompilerRegistry.IRelative<AutoMovieStagingFindingKind>[] {
  const spans: readonly (IGroupSpan | null)[] = holdingStatementSpans ?? statements.map(
    (statement: IAutoMovieResolvedStatement): IGroupSpan | null =>
      holdingSpan(groups, statement),
  );
  const holders: readonly (readonly [statement: number, span: IGroupSpan])[][] = bodies.map(
    () => [],
  );
  statements.forEach(
    (
      one: IAutoMovieResolvedStatement,
      index: number,
    ): void => {
      const span: IGroupSpan | null = spans[index]!;
      if (one.statement.type !== "relation" || span === null) return;
      const needs = frameNeedsByStatement?.[index] ??
        one.frames.flatMap((frame) => frameNeeds(frame));
      const held: Set<number> = new Set();
      for (let i: number = 0; i < needs.length; ++i) {
        const pair = needs[i]!;
        if (pair[1] < 0) held.add(pair[0]);
      }
      for (const body of held) holders[body]!.push([index, span]);
    },
  );
  let moved: ReturnType<typeof isMovedWithin> | undefined;
  return bodies.flatMap((
    { id, fixed, rig }: IAutoMovieResolvedBody,
    body: number,
  ) => {
    if (fixed || rig.coordinates.length > 0) return [];
    const errors: IAutoMovieCompilerRegistry.IRelative<AutoMovieStagingFindingKind>[] = [];
    const order = holders[body].sort(([a, one], [b, other]): number => one.from - other.from || a - b);
    if (order.length < 2) return [];
    const begins = new Set<number>();
    let released: Map<string, number> | undefined;
    let returningFrom: Map<number, number> | undefined;
    for (const [number, span] of order) {
      const { statement, address, frames } = statements[number];
      if (statement.type !== "relation") continue;
      if (statement.begin !== undefined) begins.add(span.from);
      if (!attachments || span.single || statement.meet !== "frames" || statement.lead !== 1 ||
        address.path.length !== 1 || address.passes.length !== 0 ||
        address.path[0] !== statement.id) continue;
      const attachment = attachments.get(statement.id);
      if (!attachment || attachment.base !== id || !frames[1] ||
        !frameNeeds(frames[1]).some(([base, moment]) => base === body && moment < 0)) continue;
      // A gap starts at the latest release of any holder. Keep every tied
      // pair eligible, even when an unrelated statement comes first.
      released ??= new Map();
      const previous = released.get(attachment.pair);
      if (previous !== undefined && previous < span.from) {
        returningFrom ??= new Map();
        returningFrom.set(span.from, Math.max(previous, returningFrom.get(span.from) ?? -1));
      }
      if (previous === undefined || previous < span.to)
        released.set(attachment.pair, span.to);
    }
    let last: readonly [statement: number, span: IGroupSpan] | null = null;
    for (const next of order) {
      const [index, { from }]: readonly [number, IGroupSpan] = next;
      if (last !== null && from > last[1].to) {
        const [before, { to }]: readonly [number, IGroupSpan] = last;
        const meant: boolean = begins.has(from) || returningFrom?.get(from) === to ||
          (moved ??= isMovedWithin(statements, spans))(body, to, from);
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
