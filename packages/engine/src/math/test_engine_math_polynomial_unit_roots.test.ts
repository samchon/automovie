import { AutoMovieEngineMath } from "@automovie/engine";
import { TestValidator } from "../../../../test/src/support/TestValidator";

import { nclose } from "../../../../test/src/features/internal/predicates";

/**
 * `polynomialUnitRoots` finds the real roots on [0, 1] of a polynomial given by
 * ascending coefficients.
 *
 * Scenarios:
 *
 * 1. A constant and the zero polynomial have none.
 * 2. 2x - 1 has the root 1/2; x^2 - 1/4 has only 1/2 on the interval (-1/2 lies
 *    outside).
 * 3. X^2 - x + 3/16 = (x - 1/4)(x - 3/4) has both roots, ascending.
 * 4. X^2 - x has the roots 0 and 1 at the ends.
 * 5. A rounded critical value can be on either side of an exact tangent.
 * 6. A perturbation of that tangent admits two nearby roots or none.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Covers constant and zero polynomials, linear and quadratic roots, endpoint inclusion and out-of-interval filtering.
 * @evidence contracts/development/testing.md#behavioral-verification Passes ascending coefficient arrays directly to polynomialUnitRoots and compares the ordered result arrays.
 * @evidence contracts/development/testing.md#independent-expectations Factoring gives the ordered simple, endpoint and tangent roots. Perturbing (5x - 1)^2 by a signed exact square separates a split from a positive minimum.
 */
export function test_engine_math_polynomial_unit_roots(): void {
  function near(roots: number[], expected: number[]): boolean {
    return (
      roots.length === expected.length &&
      roots.every((r: number, i: number): boolean =>
        nclose(r, expected[i]!, 1e-12),
      )
    );
  }
  TestValidator.equals(
    "constant",
    AutoMovieEngineMath.polynomialUnitRoots([5]),
    [],
  );
  TestValidator.equals(
    "zero",
    AutoMovieEngineMath.polynomialUnitRoots([0, 0, 0]),
    [],
  );
  TestValidator.predicate(
    "linear",
    near(AutoMovieEngineMath.polynomialUnitRoots([-1, 2]), [0.5]),
  );
  TestValidator.predicate(
    "one inside",
    near(AutoMovieEngineMath.polynomialUnitRoots([-0.25, 0, 1]), [0.5]),
  );
  TestValidator.predicate(
    "two",
    near(
      AutoMovieEngineMath.polynomialUnitRoots([0.1875, -1, 1]),
      [0.25, 0.75],
    ),
  );
  TestValidator.predicate(
    "ends",
    near(AutoMovieEngineMath.polynomialUnitRoots([0, -1, 1]), [0, 1]),
  );
  TestValidator.equals(
    "none inside",
    AutoMovieEngineMath.polynomialUnitRoots([1, 0, 1]),
    [],
  );
  for (const divisor of [5, 19])
    for (const scale of [2 ** -500, 1, 2 ** 500])
      TestValidator.predicate(
        "a tangent contributes one root despite rounding its critical value",
        near(
          AutoMovieEngineMath.polynomialUnitRoots([
            scale,
            -2 * divisor * scale,
            divisor ** 2 * scale,
          ]),
          [1 / divisor],
        ),
      );
  const shift: number = 2 ** -23;
  TestValidator.predicate(
    "a nearby negative minimum has two distinct roots",
    near(AutoMovieEngineMath.polynomialUnitRoots([1 - shift ** 2, -10, 25]), [
      (1 - shift) / 5,
      (1 + shift) / 5,
    ]),
  );
  TestValidator.equals(
    "a nearby positive minimum has no root",
    AutoMovieEngineMath.polynomialUnitRoots([1 + shift ** 2, -10, 25]),
    [],
  );
}
