import { AutoMovieEngineConstruction } from "@automovie/engine";
import { TestValidator } from "../../../../test/src/support/TestValidator";

import { throwsError } from "../../../../test/src/features/internal/throwsError";

/**
 * `rootsViewPolynomial(coefficients)` lists the roots inside (0, 1) of a
 * polynomial of degree at most nine, and `rootsViewSinPolynomial` those of P(t)
 * + a sin(offset + span t) on a subinterval.
 *
 * Scenarios:
 *
 * 1. (t - 0.2)(t - 0.5)(t - 0.9) gives 0.2, 0.5, 0.9 within 1e-12; 2t - 1 gives
 *    0.5; t - 2 none; a constant and zero none.
 * 2. The double root (t - 0.4)^2 is kept as an observation near 0.4 within 1e-7.
 * 3. Eleven coefficients are refused (RangeError).
 * 4. -0.5 + sin(pi t) on [0, 1] (offset 0, span pi) is zero at 1/6 and 5/6 within
 *    1e-12; on the subinterval [0, 0.5] only 1/6. The tangent of sin(pi t) - 1
 *    is at the only interior derivative zero, exactly t=1/2.
 * 5. With no sine it is the polynomial's roots inside the interval; a span past pi
 *    and a reversed interval are refused with the premise message.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names isolated and repeated polynomial roots, the bounded sine interval, tangent extremum and inadmissible search space.
 * @evidence contracts/development/testing.md#behavioral-verification Calls the polynomial and mixed sine root owners on explicit coefficients and subintervals and measures returned roots or refusals.
 * @evidence contracts/development/testing.md#independent-expectations The written factored polynomial fixes its roots. Sine of πt equals one half at 1/6 and 5/6, while its interior maximum gives the tangent root at 1/2.
 */
export function test_engine_geometry_view_polynomial_roots(): void {
  function near(
    a: readonly number[],
    b: readonly number[],
    e: number,
  ): boolean {
    return (
      a.length === b.length &&
      a.every((x: number, i: number): boolean => Math.abs(x - b[i]!) <= e)
    );
  }

  // 1.
  // (t - 0.2)(t - 0.5)(t - 0.9) = t^3 - 1.6 t^2 + 0.73 t - 0.09
  TestValidator.predicate(
    "cubic",
    near(
      AutoMovieEngineConstruction.rootsViewPolynomial([-0.09, 0.73, -1.6, 1]),
      [0.2, 0.5, 0.9],
      1e-12,
    ),
  );
  TestValidator.predicate(
    "linear",
    near(
      AutoMovieEngineConstruction.rootsViewPolynomial([-1, 2]),
      [0.5],
      1e-15,
    ),
  );
  TestValidator.equals(
    "none",
    [
      AutoMovieEngineConstruction.rootsViewPolynomial([-2, 1]),
      AutoMovieEngineConstruction.rootsViewPolynomial([3]),
      AutoMovieEngineConstruction.rootsViewPolynomial([0, 0]),
    ],
    [[], [], []],
  );

  // 2.
  const double: number[] = AutoMovieEngineConstruction.rootsViewPolynomial([
    0.16, -0.8, 1,
  ]);
  TestValidator.predicate(
    "double",
    double.length >= 1 &&
      double.every((t: number): boolean => Math.abs(t - 0.4) <= 1e-7),
  );

  // 3.
  TestValidator.predicate(
    "eleven",
    throwsError(
      (): unknown =>
        AutoMovieEngineConstruction.rootsViewPolynomial(
          new Array<number>(11).fill(1),
        ),
      "at most ten coefficients",
    ),
  );

  // 4.
  const whole = AutoMovieEngineConstruction.rootsViewSinPolynomial(
    [-0.5],
    0,
    Math.PI,
    1,
  );
  TestValidator.predicate(
    "sine",
    whole.success && near(whole.value, [1 / 6, 5 / 6], 1e-12),
  );
  const half = AutoMovieEngineConstruction.rootsViewSinPolynomial(
    [-0.5],
    0,
    Math.PI,
    1,
    [0, 0.5],
  );
  TestValidator.predicate(
    "subinterval",
    half.success && near(half.value, [1 / 6], 1e-12),
  );
  TestValidator.equals(
    "tangent sine maximum",
    AutoMovieEngineConstruction.rootsViewSinPolynomial([-1], 0, Math.PI, 1),
    { success: true, value: [0.5] },
  );

  // 5.
  const plain = AutoMovieEngineConstruction.rootsViewSinPolynomial(
    [-0.09, 0.73, -1.6, 1],
    0,
    1,
    0,
    [0.3, 1],
  );
  TestValidator.predicate(
    "no sine",
    plain.success && near(plain.value, [0.5, 0.9], 1e-12),
  );
  for (const bad of [
    AutoMovieEngineConstruction.rootsViewSinPolynomial([1], 1, 3, 1),
    AutoMovieEngineConstruction.rootsViewSinPolynomial(
      [1],
      0,
      1,
      1,
      [0.6, 0.2],
    ),
  ])
    TestValidator.predicate(
      "premise",
      !bad.success && bad.reason.includes("increasing angular subinterval"),
    );
}
