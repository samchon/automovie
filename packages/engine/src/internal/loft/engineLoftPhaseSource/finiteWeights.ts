import { AutoMovieEngineMath } from "../../../math/AutoMovieEngineMath";

/**
 * Tell whether a station weight row is representable.
 *
 * Detects overflow of the weight arithmetic, not invalid input.
 */
export function finiteWeights(row: readonly number[]): boolean {
  return !row.some(AutoMovieEngineMath.overflowsBinary64);
}
