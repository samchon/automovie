import { AutoMovieCoreMath } from "@automovie/core";

import { ARCHETYPE_MASS_ARITHMETIC_HIGH } from "./ARCHETYPE_MASS_ARITHMETIC_HIGH";
import { ARCHETYPE_MASS_ARITHMETIC_NORMAL } from "./ARCHETYPE_MASS_ARITHMETIC_NORMAL";
import { multiplyArchetypeMassArithmetic } from "./multiplyArchetypeMassArithmetic";
import { quotientArchetypeMassArithmetic } from "./quotientArchetypeMassArithmetic";

/*
 * Scalar arithmetic shared by archetype mass allocation and weighted centres.
 * Ordinary finite products use binary64 directly; representability boundaries
 * and a scaled mean losing subnormal precision use exact dyadic arithmetic.
 */
/**
 * Compute a_b/(c_d) without losing a representable result to intermediate
 * scale.
 *
 * @param a Finite nonnegative first numerator factor.
 * @param b Finite nonnegative second numerator factor.
 * @param c Finite positive first denominator factor.
 * @param d Finite positive second denominator factor.
 * @returns The ratio, with binary64 underflow or overflow only at the final
 *   result.
 * @throws {Error} For invalid scalar premises.
 */
export function ratioArchetypeMassArithmetic(
  a: number,
  b: number,
  c: number,
  d: number,
): number {
  if (a < 0 || b < 0 || c <= 0 || d <= 0)
    throw new Error(
      "Mass ratios need nonnegative numerators and positive denominators",
    );
  if (a === 0 || b === 0) return 0;
  const numerator: number = a * b;
  const denominator: number = c * d;
  const ordinary: number = numerator / denominator;
  if (
    numerator >= ARCHETYPE_MASS_ARITHMETIC_NORMAL &&
    denominator >= ARCHETYPE_MASS_ARITHMETIC_NORMAL &&
    ordinary >= ARCHETYPE_MASS_ARITHMETIC_NORMAL &&
    ordinary < ARCHETYPE_MASS_ARITHMETIC_HIGH
  )
    return ordinary;
  return quotientArchetypeMassArithmetic(
    multiplyArchetypeMassArithmetic(
      [a, b],
      AutoMovieCoreMath.decomposeFiniteBinary64,
    ),
    multiplyArchetypeMassArithmetic(
      [c, d],
      AutoMovieCoreMath.decomposeFiniteBinary64,
    ),
  );
}
