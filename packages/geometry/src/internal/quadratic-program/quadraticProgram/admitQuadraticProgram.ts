import { type IAutoMovieQuadraticRow } from "@automovie/interface";

import type { IAutoMovieSolveQuadraticProgram } from "../../../math/algebra/IAutoMovieSolveQuadraticProgram";
import { admitQuadraticScalar } from "./admitQuadraticScalar";
import { admitQuadraticVector } from "./admitQuadraticVector";

/**
 * Check a diagonal program's admission rules without building its matrix.
 *
 * The program needs 1 to 2^31-1 variables, at most 2^31-1 rows, complete
 * vectors, a nonnegative diagonal, unique in-range indices and ordered nullable
 * bounds. Every coefficient and nonnull endpoint must stay strictly below the
 * 1e30 sentinel. Inactive rows are checked too. Throws before assembly; inputs
 * are only read. Storage may still fail to allocate later.
 */
export function admitQuadraticProgram(
  input: [IAutoMovieSolveQuadraticProgram.IInput][0],
): void {
  const variables: number = input.diagonal.length;
  if (
    variables === 0 ||
    variables > 0x7fffffff ||
    input.rows.length > 0x7fffffff
  )
    throw new Error(
      "Quadratic program needs positive int32 variable dimensions.",
    );
  admitQuadraticVector(input.diagonal, variables);
  admitQuadraticVector(input.linear, variables);
  if (input.initial !== undefined)
    admitQuadraticVector(input.initial, variables);
  for (let at: number = 0; at < variables; at++)
    if (input.diagonal[at]! < 0)
      throw new Error("Quadratic diagonal must be nonnegative.");
  // The last row that used each variable, so a repeated index inside one row
  // is found without a per-row set.
  const lastRow: Int32Array = new Int32Array(variables).fill(-1);
  for (let i: number = 0; i < input.rows.length; i++) {
    const row: IAutoMovieQuadraticRow = input.rows[i]!;
    admitQuadraticVector(row.weights, row.indices.length);
    for (let j: number = 0; j < row.indices.length; j++) {
      const id: number = row.indices[j]!;
      if (
        !Number.isInteger(id) ||
        id < 0 ||
        id >= variables ||
        lastRow[id] === i
      )
        throw new Error(
          "Quadratic row needs unique in-range integer indices.",
        );
      lastRow[id] = i;
    }
    const lower: number =
      row.lower === null ? -Infinity : admitQuadraticScalar(row.lower);
    const upper: number =
      row.upper === null ? Infinity : admitQuadraticScalar(row.upper);
    if (lower > upper)
      throw new Error("Quadratic interval bounds must be ordered.");
  }
}
