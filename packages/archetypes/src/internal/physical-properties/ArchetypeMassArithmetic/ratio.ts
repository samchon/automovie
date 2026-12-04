import { AutoMovieEngineMath } from "@automovie/engine";

import { NORMAL } from "./NORMAL";
import { HIGH } from "./HIGH";
import { quotient } from "./quotient";
import { multiply } from "./multiply";

/*
 * Scalar arithmetic shared by archetype mass allocation and weighted centres.
 * Ordinary finite products use binary64 directly; representability boundaries
 * and a scaled mean losing subnormal precision use exact dyadic arithmetic.
 */
/**
 * Compute a_b/(c_d) without losing a representable result to intermediate
 * scale.
 * Parameter a: Finite nonnegative first numerator factor.
 * Parameter b: Finite nonnegative second numerator factor.
 * Parameter c: Finite positive first denominator factor.
 * Parameter d: Finite positive second denominator factor.
 * Returns: The ratio, with binary64 underflow/overflow only at the final
 * result.
 * For invalid scalar premises.
 */
export function ratio(a: number, b: number, c: number, d: number): number {
  if (a < 0 || b < 0 || c <= 0 || d <= 0)
    throw new Error(
      "Mass ratios need nonnegative numerators and positive denominators",
    );
  if (a === 0 || b === 0) return 0;
  const numerator: number = a * b;
  const denominator: number = c * d;
  const ordinary: number = numerator / denominator;
  if (
    numerator >= NORMAL &&
    denominator >= NORMAL &&
    ordinary >= NORMAL &&
    ordinary < HIGH
  )
    return ordinary;
  return quotient(
    multiply([a, b], AutoMovieEngineMath.decomposeFiniteBinary64),
    multiply([c, d], AutoMovieEngineMath.decomposeFiniteBinary64),
  );
}
