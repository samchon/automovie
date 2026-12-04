import { AutoMovieEngineMath } from "@automovie/engine";
import { TestValidator } from "../../../../test/src/support/TestValidator";

/**
 * `nearestAngleAlias` picks the 360-degree alias of an angle that a range
 * admits, the one nearest the angle itself when several do, and otherwise the
 * alias nearest the range, the one below on a tie. A null range is [0, 0].
 *
 * Scenarios:
 *
 * 1. In [-90, 90]: 45 stays, 300 becomes -60.
 * 2. In [-400, 400], where 10 has three admitted aliases, 10 stays; 500 has 140
 *    and -220 admitted and takes 140, one turn away.
 * 3. In [10, 20], which admits no alias of 200: -160 is 170 below the range and
 *    200 is 180 above it, so -160; 195 has -165 and 195 at 175 either way, and
 *    the tie goes below; -190 is 200 below and its alias 170 is 150 above, so
 *    170.
 * 4. With a null range, 359 becomes -1, one degree from zero. An already admitted
 *    signed-zero endpoint keeps the original angle.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Covers in-range aliases, nearest-range fallbacks, lower ties, the null range and preservation of admitted signed zero.
 * @evidence contracts/development/testing.md#behavioral-verification Passes degree values and literal intervals to nearestAngleAlias. A signed-zero case compares identity with Object.is.
 * @evidence contracts/development/testing.md#independent-expectations Adding or subtracting 360 preserves an angle. The written distances to [10, 20] put -160 nearer than 200, and -165 and 195 are an equal-distance tie. Null uses the distance to zero.
 */
export function test_engine_math_nearest_angle_alias(): void {
  const narrow = AutoMovieEngineMath.prepareNearestAngleAlias({
    min: -90,
    max: 90,
  });
  const broad = AutoMovieEngineMath.prepareNearestAngleAlias({
    min: -400,
    max: 400,
  });
  const positive = AutoMovieEngineMath.prepareNearestAngleAlias({
    min: 10,
    max: 20,
  });
  const zero = AutoMovieEngineMath.prepareNearestAngleAlias(null);
  TestValidator.equals(
    "the alias each range takes",
    [
      narrow(45),
      narrow(300),
      broad(10),
      broad(500),
      positive(200),
      positive(195),
      positive(-190),
      zero(359),
    ],
    [45, -60, 10, 140, -160, -165, 170, -1],
  );
  TestValidator.predicate(
    "an admitted endpoint returns the input angle unchanged",
    Object.is(zero(-0), -0),
  );
}
