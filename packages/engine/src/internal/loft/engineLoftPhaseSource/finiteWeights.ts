import { AutoMovieEngineMath } from "../../../math/AutoMovieEngineMath";

/*
 * Station weights belong to the chosen coordinate and must be representable.
 * Detects overflow of this code's own weight arithmetic, not an invalid input.
 */
export function finiteWeights(row: readonly number[]): boolean {
  return !row.some(AutoMovieEngineMath.overflowsBinary64);
}
