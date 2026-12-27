import type {
  IAutoMovieResolvedReads,
  IAutoMovieResolvedStaging,
} from "@automovie/interface";

import { listTies } from "../solve-order/listTies";
import { prepareWishes } from "./prepareWishes";
import { numberUnknowns } from "./numberUnknowns";
import { prepareWays } from "./prepareWays";
import { readStatementUnknowns } from "./readStatementUnknowns";

/** List what every statement of a staging reads, and turn the lists around. */
export function findReads(
  staging: IAutoMovieResolvedStaging,
): IAutoMovieResolvedReads {
  const roots: Int32Array = numberUnknowns(staging);
  const ways: ReturnType<typeof prepareWays> = prepareWays(staging, roots, []);
  const wished = prepareWishes(staging);
  const statements: readonly IAutoMovieResolvedReads.IStatement[] = Array.from(
    staging.statements.keys(),
    (one: number) => readStatementUnknowns(staging, roots, ways, one, wished),
  );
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
          Int32Array.from(readers),
        ),
      }),
    ),
  };
}
