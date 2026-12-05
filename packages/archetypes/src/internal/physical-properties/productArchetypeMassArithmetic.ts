import { AutoMovieEngineMath } from "@automovie/engine";

import { ARCHETYPE_MASS_ARITHMETIC_NORMAL } from "./ARCHETYPE_MASS_ARITHMETIC_NORMAL";
import { ARCHETYPE_MASS_ARITHMETIC_HIGH } from "./ARCHETYPE_MASS_ARITHMETIC_HIGH";
import { quotientArchetypeMassArithmetic } from "./quotientArchetypeMassArithmetic";
import { multiplyArchetypeMassArithmetic } from "./multiplyArchetypeMassArithmetic";
import { ARCHETYPE_MASS_ARITHMETIC_ONE } from "./ARCHETYPE_MASS_ARITHMETIC_ONE";

/**
 * Multiply up to four signed finite factors, rounding an exceptional product
 * once.
 * Parameter a: First factor.
 * Parameter b: Second factor.
 * Parameter c: Third factor, one when unused.
 * Parameter d: Fourth factor, one when unused.
 * Returns: The product, including final zero/infinity when not representable.
 */
export function productArchetypeMassArithmetic(
  a: number,
  b: number,
  c: number = 1,
  d: number = 1,
): number {
  if (a === 0 || b === 0 || c === 0 || d === 0) return 0;
  const pair: number = a * b;
  const triple: number = pair * c;
  const result: number = triple * d;
  return Math.abs(pair) >= ARCHETYPE_MASS_ARITHMETIC_NORMAL &&
    Math.abs(triple) >= ARCHETYPE_MASS_ARITHMETIC_NORMAL &&
    Math.abs(result) >= ARCHETYPE_MASS_ARITHMETIC_NORMAL &&
    Math.abs(result) < ARCHETYPE_MASS_ARITHMETIC_HIGH
    ? result
    : quotientArchetypeMassArithmetic(
        multiplyArchetypeMassArithmetic([a, b, c, d], AutoMovieEngineMath.decomposeFiniteBinary64),
        ARCHETYPE_MASS_ARITHMETIC_ONE,
      );
}
