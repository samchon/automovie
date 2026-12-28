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
  if (statements.length === 0) return parts.map(() => []);
  const wanted: ReadonlySet<number> = new Set(statements);
  const byBody: Map<number, ReadonlySet<number>> = new Map();

  const collectReadBy = (statement: number, target: Set<number>): void => {
    if (byBody.size === 0) return;
    const bodies = bodiesOfStatement(staging.statements, staging.statements[statement]!);
    for (let i: number = 0; i < bodies.length; ++i) {
      const movers: ReadonlySet<number> | undefined = byBody.get(bodies[i]!);
      if (movers === undefined) continue;
      for (const mover of movers) target.add(mover);
    }
  };

  for (let i: number = 0; i < carried.length; ++i) {
    const { body, statement } = carried[i]!;
    const own: Set<number> = new Set();
    if (wanted.has(statement)) own.add(statement);
    collectReadBy(statement, own);
    if (own.size > 0) byBody.set(body, own);
  }

  const found: (readonly number[])[] = new Array(parts.length);
  for (let p: number = 0; p < parts.length; ++p) {
    const part: IAutoMovieResolvedPart = parts[p]!;
    const partStatements: Int32Array = part.statements;
    const own: number[] = [];
    for (let i: number = 0; i < partStatements.length; ++i) {
      const one: number = partStatements[i]!;
      if (wanted.has(one)) own.push(one);
    }
    if (own.length > 0) {
      found[p] = own;
      continue;
    }
    const merged: Set<number> = new Set();
    const after: Int32Array = part.after;
    for (let i: number = 0; i < after.length; ++i) {
      const prev: readonly number[] = found[after[i]!]!;
      for (let j: number = 0; j < prev.length; ++j) merged.add(prev[j]!);
    }
    if (byBody.size > 0) {
      for (let i: number = 0; i < partStatements.length; ++i)
        collectReadBy(partStatements[i]!, merged);
    }
    found[p] = merged.size === 0 ? [] : Array.from(merged).sort((a, b) => a - b);
  }
  return found;
}
