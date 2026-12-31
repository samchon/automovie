import type {
  IAutoMovieResolvedReads,
  IAutoMovieResolvedStaging,
  IAutoMovieResolvedStatement,
} from "@automovie/interface";

import type { IReadSource } from "./IReadSource";
import type { IReadWays } from "./IReadWays";
import type { IStatementSources } from "./IStatementSources";
import type { ResolvedAtom } from "./ResolvedAtom";
import { keptValues } from "./keptValues";
import { limitUnknowns } from "./limitUnknowns";
import { listAtoms } from "./listAtoms";
import { listChanged } from "./listChanged";
import { listUnknowns } from "./listUnknowns";
import type { prepareSolidOwners } from "./prepareSolidOwners";
import type { prepareWays } from "./prepareWays";
import { readSources } from "./readSources";

/**
 * Tell everything on which one statement depends, with each body at its own place.
 *
 * @param roots The numbering, by `numberUnknowns`.
 * @param ways The ways of the staging with each body at its own place, by `prepareWays`.
 * @param statement Its number.
 */
export function readStatementUnknowns(
  staging: IAutoMovieResolvedStaging,
  roots: Int32Array,
  ways: ReturnType<typeof prepareWays>,
  statement: number,
  wished: (body: number) => boolean,
  ownersOf: ReturnType<typeof prepareSolidOwners>,
): IAutoMovieResolvedReads.IStatement {
  const resolved: IAutoMovieResolvedStatement = staging.statements[statement]!;
  const atoms: readonly ResolvedAtom[] = listAtoms(resolved);
  const sources: IStatementSources = readSources(
    staging,
    roots,
    resolved,
    atoms,
    wished,
    ownersOf,
  );
  const { reads, may }: IReadWays = ways(sources);
  const all: readonly IReadSource[] = [...sources.compared, ...sources.named];
  const ends: Map<string, IAutoMovieResolvedReads.IEnd> = new Map<string, IAutoMovieResolvedReads.IEnd>(
    all.flatMap((source) =>
      source.ends.map(
        (end): readonly [string, IAutoMovieResolvedReads.IEnd] => [
          `${end.body} ${end.link} ${end.target}`,
          end,
        ],
      ),
    ),
  );
  const numbers: Int32Array = Int32Array.from(reads).sort();
  const moves: Int32Array = Int32Array.from(limitUnknowns(staging, roots, resolved, atoms, may)).sort();
  const found: Pick<IAutoMovieResolvedReads.IStatement, "ends" | "may" | "unknowns"> = {
    ends: Array.from(ends.values()),
    unknowns: listUnknowns(roots, numbers),
    may: listUnknowns(roots, moves),
  };
  return {
    ...found,
    reads: numbers,
    moves,
    world: all.some(({ world }): boolean => world),
    changes: listChanged(staging, statement, found, sources.loose),
    values: keptValues(atoms),
    statements: Int32Array.from(sources.statements),
    loose: Int32Array.from(sources.loose),
    masses: Int32Array.from(sources.masses),
    carried: Int32Array.from(sources.carried),
  };
}
