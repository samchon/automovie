import { AutoMovieGeometryMath } from "@automovie/geometry";
const overflowsBinary64 = AutoMovieGeometryMath.overflowsBinary64;

/*
 * Sum one placed coordinate term by term, refusing the first product or
 * partial sum of finite operands that overflows binary64.
 */
export function place(origin: number, terms: readonly number[]): number {
  let sum: number = origin;
  for (const term of terms) {
    sum += term;
    // Detects overflow of this code's own placement terms, not an invalid
    // input.
    if (
      overflowsBinary64(term) ||
      overflowsBinary64(sum)
    )
      throw new Error("Surface placement overflows its coordinates.");
  }
  return sum;
}
