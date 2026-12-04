import { AutoMovieEngineMath } from "@automovie/engine";
import { TestValidator } from "../../../../test/src/support/TestValidator";

import { nclose } from "../../../../test/src/features/internal/predicates";

/**
 * `prepareCubicHermiteValue` prepares one scalar of glTF cubic Hermite interpolation.
 *
 * Scenarios:
 *
 * 1. Shares zero and one give the left and right values.
 * 2. Zero tangents at share one half give the mean of the two values.
 * 3. A unit outgoing tangent over two seconds contributes 0.25 at share one half.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Covers scalar interpolation endpoints, a zero-tangent midpoint and span-weighted tangent contribution.
 * @evidence contracts/development/testing.md#behavioral-verification Prepares three curves with literal endpoint values, tangents and spans, resampling the first curve at both endpoints.
 * @evidence contracts/development/testing.md#independent-expectations Hermite basis weights reduce to endpoint selection at shares zero and one. At one half the endpoint weights are equal and the outgoing tangent weight is 1/8, giving 1/4 for a unit tangent over span two.
 */
export function test_engine_math_cubic_hermite_value(): void {
  const endpoints: (u: number) => number =
    AutoMovieEngineMath.prepareCubicHermiteValue(3, 5, 9, 7, 2);
  const flatTangents: (u: number) => number =
    AutoMovieEngineMath.prepareCubicHermiteValue(2, 0, 6, 0, 1);
  const outgoingTangent: (u: number) => number =
    AutoMovieEngineMath.prepareCubicHermiteValue(0, 1, 0, 0, 2);
  TestValidator.predicate("left", nclose(endpoints(0), 3, 1e-12));
  TestValidator.predicate("right", nclose(endpoints(1), 9, 1e-12));
  TestValidator.predicate("middle", nclose(flatTangents(0.5), 4, 1e-12));
  TestValidator.predicate("tangent", nclose(outgoingTangent(0.5), 0.25, 1e-12));
}
