import { AutoMovieGeometryDependency } from "@automovie/geometry";
import type { IAutoMovieResolvedPart } from "@automovie/interface";

import { listUnknowns } from "../staging-reading/listUnknowns";
import type { IOrderedRing } from "./IOrderedRing";
import type { IStatementRow } from "./IStatementRow";
import { orderRings } from "./orderRings";

/**
 * Join the statements that share an unknown they may move, and order the parts by what
 * they take from each other.
 *
 * Parts that take from each other in a ring are solved as one. Among parts that could come
 * next the one with the smallest statement comes first. An unknown that no statement may
 * move belongs to no part.
 *
 * @param roots The numbering of the unknowns, by `numberUnknowns`.
 * @param rows The statements that may move something.
 * @param ties Unknowns that a rig ties, each list with those alone that may move.
 */
export function findParts(
  roots: Int32Array,
  rows: readonly IStatementRow[],
  ties: readonly (readonly number[])[],
): readonly IAutoMovieResolvedPart[] {
  const together: readonly (readonly number[])[] = [
    ...rows.map(({ own }): readonly number[] => own),
    ...ties,
  ];
  const labels: readonly number[] = AutoMovieGeometryDependency.group(
    roots[roots.length - 1]!,
    together.flatMap((unknowns): readonly (readonly [number, number])[] =>
      unknowns.slice(1).map((unknown: number) => [unknowns[0]!, unknown]),
    ),
  );
  const first: readonly number[] = [...rows].sort((a, b): number => a.statement - b.statement).map(
    ({ own }): number => labels[own[0]!]!,
  );
  // The sets of unknowns that a statement moves, in the order of their first statement.
  const sets: readonly number[] = Array.from(new Set<number>(first));
  const setOf: ReadonlyMap<number, number> = new Map<number, number>(
    sets.map((label: number, set: number): readonly [number, number] => [
      label,
      set,
    ]),
  );
  const needs: readonly Set<number>[] = sets.map(
    (): Set<number> => new Set<number>(),
  );
  for (const { own, uses } of rows) {
    const set: number = setOf.get(labels[own[0]!]!)!;
    for (const used of uses) {
      const before: number | undefined = setOf.get(labels[used]!);
      if (before !== undefined && before !== set) needs[set]!.add(before);
    }
  }
  const rings: readonly IOrderedRing[] = orderRings(
    needs.map((need): readonly number[] => Array.from(need)),
  );
  // The part of each set. The sets stand by their first statement, so the parts do too.
  const places: Int32Array = new Int32Array(sets.length);
  for (const [place, { members }] of rings.entries())
    for (const set of members) places[set] = place;
  const partOf = (unknown: number): number => {
    const set: number | undefined = setOf.get(labels[unknown]!);
    return set === undefined ? -1 : places[set]!;
  };
  const statements: readonly number[][] = rings.map((): number[] => []);
  for (const { statement, own } of rows)
    statements[partOf(own[0]!)]!.push(statement);
  const unknowns: readonly Set<number>[] = rings.map(
    (): Set<number> => new Set<number>(),
  );
  for (const unknown of together.flat())
    if (partOf(unknown) >= 0) unknowns[partOf(unknown)]!.add(unknown);
  return rings.map(
    ({ after }, place: number): IAutoMovieResolvedPart => ({
      statements: Int32Array.from(
        statements[place]!.sort((a: number, b: number): number => a - b),
      ),
      unknowns: listUnknowns(roots, unknowns[place]!),
      after: Int32Array.from(after),
    }),
  );
}
