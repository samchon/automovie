import { AutoMovieEngineMath } from "@automovie/engine";

import { productArchetypeMassArithmetic } from "./productArchetypeMassArithmetic";
import { ARCHETYPE_MASS_ARITHMETIC_NORMAL } from "./ARCHETYPE_MASS_ARITHMETIC_NORMAL";
import type { IArchetypeMassArithmeticDyadic } from "./IArchetypeMassArithmeticDyadic";
import { addArchetypeMassArithmetic } from "./addArchetypeMassArithmetic";
import { multiplyArchetypeMassArithmetic } from "./multiplyArchetypeMassArithmetic";

/**
 * Form a positive local weight without admitting lost subnormal precision.
 *
 * @param a Finite positive first local factor.
 * @param b Finite positive second local factor.
 * @returns The ordinary normal product or an exact positive subnormal product;
 *   null for zero, overflow or inexact subnormal local representation.
 * @throws {Error} For nonpositive factors.
 */
export function localProductArchetypeMassArithmetic(a: number, b: number): number | null {
  if (a <= 0 || b <= 0)
    throw new Error("Local mass products need positive factors");
  const result: number = productArchetypeMassArithmetic(a, b);
  if (result <= 0 || result === Infinity) return null;
  if (result >= ARCHETYPE_MASS_ARITHMETIC_NORMAL) return result;
  const represented: IArchetypeMassArithmeticDyadic =
    AutoMovieEngineMath.decomposeFiniteBinary64(result);
  return addArchetypeMassArithmetic([
    multiplyArchetypeMassArithmetic([a, b], AutoMovieEngineMath.decomposeFiniteBinary64),
    { significand: -represented.significand, exponent: represented.exponent },
  ]).significand === 0n
    ? result
    : null;
}
