import { AutoMovieEngineMath } from "../../../math/AutoMovieEngineMath";

/**
 * Multiply two row-major three-by-three matrices into a fresh matrix.
 *
 * Provide nine finite entries per operand. Products and partial sums follow
 * binary64 arithmetic. A wrong length or an overflowing product or partial
 * sum throws.
 */
export function multiply(
  left: readonly number[],
  right: readonly number[],
): number[] {
  if (left.length !== 9 || right.length !== 9)
    throw new Error("matrix3: two complete row-major matrices required");
  const result: number[] = new Array<number>(9).fill(0);
  for (let row: number = 0; row < 3; row++) {
    for (let column: number = 0; column < 3; column++) {
      for (let at: number = 0; at < 3; at++) {
        const term: number = left[3 * row + at]! * right[3 * at + column]!;
        result[3 * row + column] += term;
        // Products and sums of finite entries can overflow binary64.
        if (
          AutoMovieEngineMath.overflowsBinary64(term) ||
          AutoMovieEngineMath.overflowsBinary64(result[3 * row + column]!)
        )
          throw new Error("matrix3: product is not representable");
      }
    }
  }
  return result;
}
