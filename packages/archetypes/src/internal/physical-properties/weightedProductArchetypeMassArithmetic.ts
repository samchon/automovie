import { AutoMovieCoreMath } from "@automovie/core";

import { ARCHETYPE_MASS_ARITHMETIC_HIGH } from "./ARCHETYPE_MASS_ARITHMETIC_HIGH";
import { ARCHETYPE_MASS_ARITHMETIC_NORMAL } from "./ARCHETYPE_MASS_ARITHMETIC_NORMAL";
import type { IArchetypeMassArithmeticDyadic } from "./IArchetypeMassArithmeticDyadic";
import { multiplyArchetypeMassArithmetic } from "./multiplyArchetypeMassArithmetic";
import { productArchetypeMassArithmetic } from "./productArchetypeMassArithmetic";
import { quotientArchetypeMassArithmetic } from "./quotientArchetypeMassArithmetic";
import { ratioArchetypeMassArithmetic } from "./ratioArchetypeMassArithmetic";

/**
 * Factor one allocated mass into every signed geometric contribution.
 *
 * @param mass Finite nonnegative total mass.
 * @param weight Finite nonnegative relative weight of this solid.
 * @param scale Finite positive weight scale.
 * @param total Finite positive dimensionless normalized weight total.
 * @returns A call-local reader of up to three finite signed geometric factors.
 *   The unit product reads the rounded allocation. Absent factors are one.
 *   Each result is
 *   mass * weight * a * b * c / (scale * total).
 * @throws {Error} For invalid allocation premises.
 */
export function weightedProductArchetypeMassArithmetic(
  mass: number,
  weight: number,
  scale: number,
  total: number,
): (a: number, b?: number, c?: number) => number {
  const allocated: number = ratioArchetypeMassArithmetic(
    mass,
    weight,
    scale,
    total,
  );
  if (
    allocated >= ARCHETYPE_MASS_ARITHMETIC_NORMAL &&
    allocated < ARCHETYPE_MASS_ARITHMETIC_HIGH
  )
    return (a: number, b: number = 1, c: number = 1): number =>
      a === 1 && b === 1 && c === 1
        ? allocated
        : productArchetypeMassArithmetic(allocated, a, b, c);
  const numerator: IArchetypeMassArithmeticDyadic = multiplyArchetypeMassArithmetic(
    [mass, weight],
    AutoMovieCoreMath.decomposeFiniteBinary64,
  );
  const denominator: IArchetypeMassArithmeticDyadic = multiplyArchetypeMassArithmetic(
    [scale, total],
    AutoMovieCoreMath.decomposeFiniteBinary64,
  );
  return (a: number, b: number = 1, c: number = 1): number => {
    if (a === 1 && b === 1 && c === 1) return allocated;
    if (a === 0 || b === 0 || c === 0) return 0;
    const geometric: IArchetypeMassArithmeticDyadic = multiplyArchetypeMassArithmetic(
      [a, b, c],
      AutoMovieCoreMath.decomposeFiniteBinary64,
    );
    return quotientArchetypeMassArithmetic(
      {
        significand: numerator.significand * geometric.significand,
        exponent: numerator.exponent + geometric.exponent,
      },
      denominator,
    );
  };
}
