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
): IAutoMovieResolvedReads.IStatement {
  const resolved: IAutoMovieResolvedStatement = staging.statements[statement]!;
  const atoms: readonly ResolvedAtom[] = listAtoms(resolved);
  const sources: IStatementSources = readSources(
    staging,
    roots,
    resolved,
    atoms,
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
  const found: Pick<IAutoMovieResolvedReads.IStatement, "ends" | "may" | "unknowns"> = {
    ends: Array.from(ends.values()),
    unknowns: listUnknowns(roots, reads),
    may: listUnknowns(
      roots,
      limitUnknowns(staging, roots, resolved, atoms, may),
    ),
  };
  return {
    ...found,
    world: all.some(({ world }): boolean => world),
    changes: listChanged(staging, statement, found, sources.loose),
    values: keptValues(atoms),
    statements: Int32Array.from(sources.statements),
    loose: Int32Array.from(sources.loose),
    masses: Int32Array.from(sources.masses),
    carried: Int32Array.from(sources.carried),
  };
}
