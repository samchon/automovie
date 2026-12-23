import type { IAutoMovieSolveQuadraticProgram } from "../../../math/algebra/IAutoMovieSolveQuadraticProgram";


/**
 * Complementarity of a row value and multiplier.
 *
 * Follows the endpoint and null-bound convention, also used to verify dual
 * projection.
 *
 * @param row The original row.
 * @param value The row value `a·x`.
 * @param multiplier The signed row multiplier.
 * @returns `|y · (a·x − endpoint)|` for the endpoint the sign selects, `|y|`
 * when that endpoint is unbounded, and 0 for an equality row.
 */
export function readQuadraticRefinementComplementarity(
  row: IAutoMovieSolveQuadraticProgram.IInput["rows"][number],
  value: number,
  multiplier: number,
): number {
  if (row.lower !== null && row.lower === row.upper) return 0;
  const bound: number | null = multiplier >= 0 ? row.upper : row.lower;
  return bound === null
    ? Math.abs(multiplier)
    : Math.abs(multiplier * (value - bound));
}
