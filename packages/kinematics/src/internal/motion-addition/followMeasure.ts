import type {
  IAutoMovieRigFactor,
  IAutoMovieStagedCurve,
} from "@automovie/interface";

import { followTable } from "../least-work/followTable";

/**
 * Read a table over a measured curve: linear between its rows and constant beyond them.
 *
 * Between two crossings of a row the answer is the measured cubic times a number and shifted,
 * so it is exact. At a crossing its rate jumps as the table states.
 *
 * @param rows The table, its measured values rising.
 */
export function followMeasure(
  values: IAutoMovieStagedCurve,
  rows: readonly IAutoMovieRigFactor[],
  begin: number,
  end: number,
): IAutoMovieStagedCurve {
  const table = Float64Array.from(rows.flatMap(({ at, factor }) => [at, factor]));
  return followTable(values, table, 0, { start: begin, end });
}
