import { AutoMovieEngineMath } from "../../math/AutoMovieEngineMath";

/*
 * Left-associated sum of terms, each partial sum refused where it overflows.
 */
export function worldTotalSum(first: number, ...rest: number[]): number {
  let sum: number = first;
  for (const term of rest) {
    sum += term;
    if (AutoMovieEngineMath.overflowsBinary64(sum))
      throw new Error("The world total2 overflows binary64.");
  }
  return sum;
}
