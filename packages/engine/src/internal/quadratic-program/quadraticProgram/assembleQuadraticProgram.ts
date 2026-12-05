import { admitQuadraticProgram } from "./admitQuadraticProgram";
import {
  type IAutoMovieQuadraticRow,
  type IAutoMovieSolveQuadraticProgram,
} from "@automovie/interface";
import { AutoMovieEngineQuadraticInfinity } from "../../../constants/AutoMovieEngineQuadraticInfinity";
import { AutoMovieEngineMath } from "../../../math/AutoMovieEngineMath";

/**
 * Admit a sparse-row program and lay its rows out in sparse columns.
 *
 * Column `c` holds its entries from `columns[c]` to `columns[c + 1]` in
 * ascending row order; exact zero weights stay explicit. A null endpoint
 * becomes ±`AutoMovieEngineQuadraticInfinity`. `columns`, `rowIndices`,
 * `values`, `lower` and `upper` are new; `diagonal`, `linear` and `initial` are
 * the caller's arrays.
 */
export function assembleQuadraticProgram(
  input: IAutoMovieSolveQuadraticProgram.IInput,
): AutoMovieEngineMath.ISparseQuadraticProgram {
  admitQuadraticProgram(input);
  const variables: number = input.diagonal.length;
  const count: number = input.rows.length;
  const columns: number[] = new Array<number>(variables + 1).fill(0);
  for (const row of input.rows)
    for (const id of row.indices) columns[id + 1]++;
  for (let column: number = 0; column < variables; column++)
    columns[column + 1] += columns[column];
  const nonzeros: number = columns[variables]!;
  const cursor: number[] = columns.slice(0, variables);
  const rowIndices: number[] = new Array<number>(nonzeros);
  const values: number[] = new Array<number>(nonzeros);
  const lower: number[] = new Array<number>(count);
  const upper: number[] = new Array<number>(count);
  for (let i: number = 0; i < count; i++) {
    const row: IAutoMovieQuadraticRow = input.rows[i]!;
    for (let j: number = 0; j < row.indices.length; j++) {
      const at: number = cursor[row.indices[j]]++;
      rowIndices[at] = i;
      values[at] = row.weights[j]!;
    }
    lower[i] = row.lower ?? -AutoMovieEngineQuadraticInfinity;
    upper[i] = row.upper ?? AutoMovieEngineQuadraticInfinity;
  }
  return {
    diagonal: input.diagonal,
    linear: input.linear,
    columns,
    rowIndices,
    values,
    lower,
    upper,
    initial: input.initial,
  };
}
