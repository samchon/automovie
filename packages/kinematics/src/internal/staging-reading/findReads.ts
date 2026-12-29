import type {
  IAutoMovieResolvedReads,
  IAutoMovieResolvedStaging,
} from "@automovie/interface";

import { listTies } from "../solve-order/listTies";
import { numberUnknowns } from "./numberUnknowns";
import { prepareSolidOwners } from "./prepareSolidOwners";
import { prepareWays } from "./prepareWays";
import { prepareWishes } from "./prepareWishes";
import { readStatementUnknowns } from "./readStatementUnknowns";

/** List what every statement of a staging reads, and turn the lists around. */
export function findReads(
  staging: IAutoMovieResolvedStaging,
): IAutoMovieResolvedReads {
  const roots: Int32Array = numberUnknowns(staging);
  const ways: ReturnType<typeof prepareWays> = prepareWays(staging, roots, []);
  const wished = prepareWishes(staging);
  const ownersOf = prepareSolidOwners();
  const statements: readonly IAutoMovieResolvedReads.IStatement[] = Array.from(
    staging.statements.keys(),
    (one: number) => readStatementUnknowns(staging, roots, ways, one, wished, ownersOf),
  );
  const empty = new Int32Array(0);
  const rows = staging.bodies.map(
    (
      { rig },
    ): { readonly root: number[]; readonly coordinates: readonly number[][] } => ({
      root: [],
      coordinates: rig.coordinates.map((): number[] => []),
    }),
  );
  statements.forEach(({ unknowns }, statement: number): void =>
    unknowns.forEach(({ body, root, coordinates }): void => {
      if (root) rows[body]!.root.push(statement);
      for (const coordinate of coordinates)
        rows[body]!.coordinates[coordinate]!.push(statement);
    }),
  );
  return {
    roots,
    ties: listTies(staging, roots, ways),
    statements,
    bodies: rows.map(
      ({ root, coordinates }): IAutoMovieResolvedReads.IBody => ({
        root: Int32Array.from(root),
        coordinates: coordinates.map((readers: readonly number[]): Int32Array =>
          readers.length ? Int32Array.from(readers) : empty,
        ),
      }),
    ),
  };
}
