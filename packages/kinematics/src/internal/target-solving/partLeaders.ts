import type {
  IAutoMovieResolvedOrder,
  IAutoMovieResolvedPart,
  IAutoMovieResolvedStaging,
} from "@automovie/interface";

import { bodiesOfStatement } from "../staging-opening/bodiesOfStatement";

/**
 * Tell for each part of a solve which of some statements move it.
 *
 * Those that it answers itself move it. A part that takes the result of a moved one follows it, and so
 * does one that reads a body which such a statement places whole, as an arm that still holds a box when
 * a table takes it. Without them a follower stays where it was while its leader goes.
 *
 * @param parts In their order, so that what a part takes stands before it.
 * @param carried Bodies that a relation places whole, a holder before what it holds.
 * @param statements The statements that ask for the pose.
 * @returns For each part the numbers of the statements, in rising order. A part without one stays.
 */
export function partLeaders(
  staging: Pick<IAutoMovieResolvedStaging, "statements">,
  parts: readonly IAutoMovieResolvedPart[],
  carried: IAutoMovieResolvedOrder["carried"],
  statements: readonly number[],
): readonly (readonly number[])[] {
  const byBody: Map<number, ReadonlySet<number>> = new Map();
  /** What moves the bodies that a statement reads, as far as they are placed whole. */
  const readBy = (statement: number): readonly number[] =>
    byBody.size === 0
      ? []
      : bodiesOfStatement(staging.statements, staging.statements[statement]!).flatMap(
          (body) => [...byBody.get(body) ?? []],
        );
  for (const { body, statement } of carried) {
    const own: ReadonlySet<number> = new Set([
      ...(statements.includes(statement) ? [statement] : []),
      ...readBy(statement),
    ]);
    if (own.size > 0) byBody.set(body, own);
  }
  const found: (readonly number[])[] = [];
  for (const part of parts) {
    const own: readonly number[] = Array.from(part.statements).filter((one) =>
      statements.includes(one),
    );
    found.push(own.length > 0
      ? own
      : [...new Set([
        ...Array.from(part.after).flatMap((one) => found[one]!),
        ...Array.from(part.statements).flatMap(readBy),
      ])].sort((a, b) => a - b));
  }
  return found;
}
