import { AutoMovieEngineMath } from "@automovie/engine";

import { ratio } from "./ratio";
import { NORMAL } from "./NORMAL";
import { HIGH } from "./HIGH";
import { product } from "./product";
import type { IDyadic } from "./IDyadic";
import { multiply } from "./multiply";
import { quotient } from "./quotient";

/**
 * Factor one allocated mass into every signed geometric contribution.
 * Parameter mass: Finite nonnegative total mass.
 * Parameter weight: Finite nonnegative relative weight of this solid.
 * Parameter scale: Finite positive weight scale.
 * Parameter total: Finite positive dimensionless normalized weight total.
 * Returns: A call-local reader of up to three finite signed geometric
 * factors; absent factors are one. Each result is
 * mass_weight_a_b_c/(scale*total).
 * For invalid allocation premises.
 */
export function weightedProduct(
  mass: number,
  weight: number,
  scale: number,
  total: number,
): (a: number, b?: number, c?: number) => number {
  const allocated: number = ratio(mass, weight, scale, total);
  if (allocated >= NORMAL && allocated < HIGH)
    return (a: number, b: number = 1, c: number = 1): number =>
      product(allocated, a, b, c);
  const numerator: IDyadic = multiply(
    [mass, weight],
    AutoMovieEngineMath.decomposeFiniteBinary64,
  );
  const denominator: IDyadic = multiply(
    [scale, total],
    AutoMovieEngineMath.decomposeFiniteBinary64,
  );
  return (a: number, b: number = 1, c: number = 1): number => {
    if (a === 0 || b === 0 || c === 0) return 0;
    const geometric: IDyadic = multiply(
      [a, b, c],
      AutoMovieEngineMath.decomposeFiniteBinary64,
    );
    return quotient(
      {
        significand: numerator.significand * geometric.significand,
        exponent: numerator.exponent + geometric.exponent,
      },
      denominator,
    );
  };
}
