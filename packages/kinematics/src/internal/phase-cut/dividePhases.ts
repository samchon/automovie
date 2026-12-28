import type {
  IAutoMovieResolvedBody,
  IAutoMovieResolvedPhase,
  IAutoMovieResolvedStaging,
  IAutoMovieResolvedStatement,
} from "@automovie/interface";

import type { IGroupSpan } from "./IGroupSpan";
import type { IMomentGroups } from "./IMomentGroups";
import { holdingSpan } from "./holdingSpan";

/**
 * The phases between those groups at which a relation, a body, a release or an influence begins or
 * ends.
 *
 * A push at a single moment cuts too, because speeds jump there. The numbers of the
 * relations come out in rising order, and the work is as great as the answer.
 */
export function dividePhases(
  { bodies, statements }: IAutoMovieResolvedStaging,
  groups: IMomentGroups,
  holdingBodySpans?: readonly (IGroupSpan | null)[],
  holdingStatementSpans?: readonly (IGroupSpan | null)[],
): readonly IAutoMovieResolvedPhase[] {
  const { names, seconds }: IMomentGroups = groups;
  const last: number = names.length - 1;
  const cuts: Set<number> = new Set([0, last]);
  const cut = (span: IGroupSpan | null): void => {
    if (span !== null) cuts.add(span.from).add(span.to);
  };
  bodies.forEach((body: IAutoMovieResolvedBody, index: number): void =>
    cut(
      holdingBodySpans !== undefined
        ? holdingBodySpans[index]!
        : holdingSpan(groups, body),
    ),
  );
  const relations: (readonly [statement: number, span: IGroupSpan])[] = [];
  statements.forEach((
    one: IAutoMovieResolvedStatement,
    index: number,
  ): void => {
    if (
      one.statement.type !== "relation" &&
      one.statement.type !== "influence" &&
      one.statement.type !== "release"
    )
      return;
    const span: IGroupSpan | null = holdingStatementSpans !== undefined
      ? holdingStatementSpans[index]!
      : holdingSpan(groups, one);
    cut(span);
    if (span !== null && one.statement.type === "relation")
      relations.push([index, span]);
  });

  const begins: readonly number[] = last === 0
    ? [0]
    : [...cuts].sort((a: number, b: number): number => a - b).slice(0, -1);
  const phaseAt: Int32Array = new Int32Array(names.length).fill(begins.length);
  begins.forEach((group: number, phase: number): void => {
    phaseAt[group] = phase;
  });
  const lists: readonly number[][] = begins.map((): number[] => []);
  for (const [statement, { from, to }] of relations)
    // Without any length there is one phase, and all that holds there is in it.
    for (
      let phase: number = phaseAt[from];
      phase < (last === 0 ? 1 : phaseAt[to]);
      ++phase
    )
      lists[phase].push(statement);
  return begins.map((from: number, phase: number): IAutoMovieResolvedPhase => {
    const to: number = begins[phase + 1] ?? last;
    return {
      interval: { start: seconds[from], end: seconds[to] },
      from: names[from],
      to: last === 0 ? 1 : names[to],
      relations: Int32Array.from(lists[phase]),
    };
  });
}
