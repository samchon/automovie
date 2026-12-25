import type { IAutoMovieQuadraticRow } from "@automovie/interface";

import type {
  IAutoMovieQuadraticRefinementInterval,
} from "../../../math/algebra/IAutoMovieQuadraticRefinementInterval";
import type { IAutoMovieSolveQuadraticProgram } from "../../../math/algebra/IAutoMovieSolveQuadraticProgram";
import { sameQuadraticNormal } from "./sameQuadraticNormal";

/**
 * Read exact interval metadata, leaving rows and caller arrays unchanged.
 *
 * Rows with the same sorted normal share one group, which keeps the tightest
 * lower and upper endpoints and the rows that own them.
 *
 * @param input The quadratic program whose rows are grouped.
 * @returns The groups in order of their first row.
 */
export function readQuadraticRefinementIntervals(
  input: IAutoMovieSolveQuadraticProgram.IInput,
): IAutoMovieQuadraticRefinementInterval[] {
  const groups: IAutoMovieQuadraticRefinementInterval[] = [];
  const normals: number[][][] = input.rows.map(
    (row: IAutoMovieQuadraticRow): number[][] =>
      row.indices
        .map((id: number, column: number): number[] => [
          id,
          row.weights[column],
        ])
        .sort((a: number[], b: number[]): number => a[0] - b[0]),
  );
  // The group of each row: the one of the earliest row with its normal.
  const owned: IAutoMovieQuadraticRefinementInterval[] = [];
  for (const [at, pairs] of normals.entries()) {
    let first: number = 0;
    while (first < at && !sameQuadraticNormal(normals[first]!, pairs)) first++;
    owned.push(
      first < at
        ? owned[first]!
        : {
            indices: pairs.map((pair: number[]): number => pair[0]),
            weights: pairs.map((pair: number[]): number => pair[1]),
            lower: null,
            upper: null,
            lowerOwner: -1,
            upperOwner: -1,
            originals: [],
          },
    );
  }
  for (let at: number = 0; at < input.rows.length; at++) {
    const row: IAutoMovieQuadraticRow = input.rows[at];
    const group: IAutoMovieQuadraticRefinementInterval = owned[at]!;
    if (group.originals.length === 0) groups.push(group);
    group.originals.push(at);
    if (
      row.lower !== null &&
      (group.lower === null || row.lower > group.lower)
    ) {
      group.lower = row.lower;
      group.lowerOwner = at;
    }
    if (
      row.upper !== null &&
      (group.upper === null || row.upper < group.upper)
    ) {
      group.upper = row.upper;
      group.upperOwner = at;
    }
    if (
      group.lower !== null &&
      group.upper !== null &&
      group.lower > group.upper
    )
      throw new Error(
        "Exact QP interval intersection is empty: " +
          JSON.stringify({
            originals: group.originals,
            lower: group.lower,
            upper: group.upper,
            input,
          }),
      );
  }
  return groups;
}
