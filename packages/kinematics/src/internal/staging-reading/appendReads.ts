import type {
  IAutoMovieResolvedReads,
  IAutoMovieResolvedStaging,
} from "@automovie/interface";

import { numberUnknowns } from "./numberUnknowns";
import { prepareWays } from "./prepareWays";
import { readStatementUnknowns } from "./readStatementUnknowns";

/**
 * List what a staging reads whose first statements were read before.
 *
 * What a statement reads hangs on the rigs and on the statements that it names, and none names one that
 * stands behind it here. So only the statements behind the known ones are read, and the answer is that of
 * `findReads`.
 *
 * @param staging The staging with the statements at its end that are new.
 * @param known The reads of all statements before them, over the same bodies.
 */
export function appendReads(
  staging: IAutoMovieResolvedStaging,
  known: IAutoMovieResolvedReads,
): IAutoMovieResolvedReads {
  const roots: Int32Array = numberUnknowns(staging);
  const ways: ReturnType<typeof prepareWays> = prepareWays(staging, roots, []);
  const first: number = known.statements.length;
  const added: readonly IAutoMovieResolvedReads.IStatement[] = staging.statements.slice(first).map(
    (_, index) => readStatementUnknowns(staging, roots, ways, first + index),
  );
  /** The added statements that read something of a body, by number. */
  const reading = (
    reads: (unknown: IAutoMovieResolvedReads.IStatement["unknowns"][number]) => boolean,
  ): readonly number[] => added.flatMap(({ unknowns }, index) => (unknowns.some(reads) ? [first + index] : []));
  return {
    statements: [...known.statements, ...added],
    bodies: known.bodies.map((own, body): IAutoMovieResolvedReads.IBody => {
      if (!added.some(({ unknowns }) => unknowns.some((one) => one.body === body))) return own;
      return {
        root: join(own.root, reading((one) => one.body === body && one.root)),
        coordinates: own.coordinates.map((readers, coordinate) =>
          join(readers, reading((one) => one.body === body && one.coordinates.includes(coordinate))),
        ),
      };
    }),
  };
}

function join(readers: Int32Array, more: readonly number[]): Int32Array {
  return more.length === 0 ? readers : Int32Array.of(...readers, ...more);
}
