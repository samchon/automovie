import type { IAutoMovieResolvedReads, IAutoMovieResolvedStaging, IAutoMovieResolvedStatement } from "@automovie/interface";

import type { IReadSource } from "./IReadSource";
import type { IReadWays } from "./IReadWays";
import type { IStatementSources } from "./IStatementSources";
import type { ResolvedAtom } from "./ResolvedAtom";
import { findWays } from "./findWays";
import { keptValues } from "./keptValues";
import { limitUnknowns } from "./limitUnknowns";
import { listAtoms } from "./listAtoms";
import { listUnknowns } from "./listUnknowns";
import { readSources } from "./readSources";

/**
 * Tell everything on which one statement depends, with each body at its own place.
 *
 * @param roots The numbering, by `numberUnknowns`.
 */
export function readStatementUnknowns(
  staging: IAutoMovieResolvedStaging,
  roots: Int32Array,
  resolved: IAutoMovieResolvedStatement,
): IAutoMovieResolvedReads.IStatement {
  const atoms: readonly ResolvedAtom[] = listAtoms(resolved);
  const sources: IStatementSources = readSources(staging, roots, resolved, atoms);
  const { reads, may }: IReadWays = findWays(staging, roots, [], sources);
  const all: readonly IReadSource[] = [...sources.compared, ...sources.named];
  const ends: Map<string, IAutoMovieResolvedReads.IEnd> = new Map<string, IAutoMovieResolvedReads.IEnd>(
    all.flatMap((source) => source.ends.map((end): readonly [string, IAutoMovieResolvedReads.IEnd] => [`${end.body} ${end.link} ${end.target}`, end])),
  );
  return {
    ends: Array.from(ends.values()),
    world: all.some(({ world }): boolean => world),
    unknowns: listUnknowns(roots, reads),
    may: listUnknowns(roots, limitUnknowns(staging, roots, resolved, atoms, may)),
    values: keptValues(atoms),
    statements: Int32Array.from(sources.statements),
    loose: Int32Array.from(sources.loose),
    masses: Int32Array.from(sources.masses),
    carried: Int32Array.from(sources.carried),
  };
}
