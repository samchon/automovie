import { AutoMovieEngineMath } from "@automovie/engine";

import { NORMAL } from "./NORMAL";
import { HIGH } from "./HIGH";
import { quotient } from "./quotient";
import { multiply } from "./multiply";
import { ONE } from "./ONE";

/**
 * Multiply up to four signed finite factors, rounding an exceptional product
 * once.
 * Parameter a: First factor.
 * Parameter b: Second factor.
 * Parameter c: Third factor, one when unused.
 * Parameter d: Fourth factor, one when unused.
 * Returns: The product, including final zero/infinity when not representable.
 */
export function product(
  a: number,
  b: number,
  c: number = 1,
  d: number = 1,
): number {
  if (a === 0 || b === 0 || c === 0 || d === 0) return 0;
  const pair: number = a * b;
  const triple: number = pair * c;
  const result: number = triple * d;
  return Math.abs(pair) >= NORMAL &&
    Math.abs(triple) >= NORMAL &&
    Math.abs(result) >= NORMAL &&
    Math.abs(result) < HIGH
    ? result
    : quotient(
        multiply([a, b, c, d], AutoMovieEngineMath.decomposeFiniteBinary64),
        ONE,
      );
}
