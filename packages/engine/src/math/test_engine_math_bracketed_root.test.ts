import { AutoMovieEngineMath } from "@automovie/engine";
import type { IAutoMovieRootSearchLimit } from "@automovie/interface";
import { TestValidator } from "../../../../test/src/support/TestValidator";

import { throwsError } from "../../../../test/src/features/internal/predicates";

/**
 * `bracketedRoot` returns the argument where a continuous function crosses zero
 * inside its bracket.
 *
 * Scenarios:
 *
 * 1. X^2 - 2 on [0, 2], given in either order, returns the square root of two
 *    within 1e-11 at tolerance 1e-12.
 * 2. Cos x - x on [0, 1] returns the fixed point 0.7390851332151607 within 1e-12.
 * 3. A function that is zero at an end returns that end: x - 3 on [3, 5] and on
 *    [1, 3] both return exactly 3 after four reads in all.
 * 4. X^3 - 2x - 5 on [2, 3] to 1e-12 returns 2.0945514815423265 within 1e-11 in
 *    fewer than 20 evaluations (bisection needs about 40).
 * 5. The steep and flat exp(8x) - 2 on [-1, 1] returns ln 2 / 8 within 1e-11.
 * 6. Ends of one sign, and a zero tolerance, are refused.
 * 7. `bracketedRootSearch` takes the same steps for a function that always reads,
 *    giving `bracketedRoot`'s result as a success. A function with no reading
 *    at the end 0 refuses with `evaluation` at 0. One with no reading inside
 *    stops at its first chord point, 1 for x^2 - 2 on [0, 2], after reading
 *    only 0, 2 and 1.
 * 8. One step leaves a bracket of [1, 2] for x^2 - 2 in either order.
 *    The total-function entry throws when that width exceeds the tolerance.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Covers reversible brackets, endpoint roots, nonlinear convergence, and invalid root conditions.
 * @evidence contracts/development/testing.md#behavioral-verification Passes continuous scalar functions directly to bracketedRoot and records calls at endpoint and cubic cases. The two invalid inputs are exercised at the same entry.
 * @evidence contracts/development/testing.md#independent-expectations The square, linear and exponential roots come from sqrt(2), 3, and ln(2)/8. The cosine and cubic have fixed numerical references. Endpoint equality and the cubic read budget distinguish failed convergence and redundant sampling.
 */
export function test_engine_math_bracketed_root(): void {
  function close(a: number, b: number, tolerance: number): boolean {
    return Math.abs(a - b) <= tolerance;
  }
  function square(x: number): number {
    return x * x - 2;
  }
  TestValidator.predicate(
    "sqrt two upward",
    close(
      AutoMovieEngineMath.bracketedRoot(square, 0, 2, 1e-12),
      Math.SQRT2,
      1e-11,
    ),
  );
  TestValidator.predicate(
    "sqrt two downward",
    close(
      AutoMovieEngineMath.bracketedRoot(square, 2, 0, 1e-12),
      Math.SQRT2,
      1e-11,
    ),
  );
  TestValidator.predicate(
    "cosine fixed point",
    close(
      AutoMovieEngineMath.bracketedRoot(
        (x: number): number => Math.cos(x) - x,
        0,
        1,
        1e-13,
      ),
      0.7390851332151607,
      1e-12,
    ),
  );
  let calls: number = 0;
  function counted(x: number): number {
    calls++;
    return x - 3;
  }
  TestValidator.equals(
    "end root, upper",
    AutoMovieEngineMath.bracketedRoot(counted, 3, 5, 1e-9),
    3,
  );
  TestValidator.equals(
    "end root, lower",
    AutoMovieEngineMath.bracketedRoot(counted, 1, 3, 1e-9),
    3,
  );
  TestValidator.equals("reads", calls, 4);
  calls = 0;
  const cubic: number = AutoMovieEngineMath.bracketedRoot(
    (x: number): number => {
      calls++;
      return x * x * x - 2 * x - 5;
    },
    2,
    3,
    1e-12,
  );
  TestValidator.predicate(
    "cubic root",
    close(cubic, 2.0945514815423265, 1e-11),
  );
  TestValidator.predicate("few evaluations", calls < 20);
  TestValidator.predicate(
    "steep function",
    close(
      AutoMovieEngineMath.bracketedRoot(
        (x: number): number => Math.exp(8 * x) - 2,
        -1,
        1,
        1e-12,
      ),
      Math.LN2 / 8,
      1e-11,
    ),
  );
  TestValidator.predicate(
    "one sign",
    throwsError(() => AutoMovieEngineMath.bracketedRoot(square, 2, 3, 1e-9)),
  );
  TestValidator.predicate(
    "zero tolerance",
    throwsError(() => AutoMovieEngineMath.bracketedRoot(square, 0, 2, 0)),
  );

  // 7.
  TestValidator.equals(
    "search keeps the root's steps",
    AutoMovieEngineMath.bracketedRootSearch(square, 0, 2, 1e-12),
    {
      success: true,
      value: AutoMovieEngineMath.bracketedRoot(square, 0, 2, 1e-12),
    },
  );
  const asked: number[] = [];
  TestValidator.equals(
    "an unread argument stops the search",
    [
      AutoMovieEngineMath.bracketedRootSearch(
        (x: number): number | null => (x === 0 ? null : square(x)),
        0,
        2,
        1e-12,
      ),
      AutoMovieEngineMath.bracketedRootSearch(
        (x: number): number | null => {
          asked.push(x);
          return x === 0 || x === 2 ? square(x) : null;
        },
        0,
        2,
        1e-12,
      ),
    ],
    [
      { success: false, type: "evaluation", at: 0 },
      { success: false, type: "evaluation", at: 1 },
    ],
  );
  TestValidator.equals("reads before the stop", asked, [0, 2, 1]);

  const exhausted: IAutoMovieRootSearchLimit = {
    success: false,
    type: "limit",
    at: 1,
    low: 1,
    high: 2,
  };
  TestValidator.equals(
    "one step leaves an ordered bracket that still contains the root",
    [
      AutoMovieEngineMath.bracketedRootSearch(square, 0, 2, 1e-12, 1),
      AutoMovieEngineMath.bracketedRootSearch(square, 2, 0, 1e-12, 1),
    ],
    [exhausted, exhausted],
  );
  TestValidator.predicate(
    "total functions throw when the bracket is still too wide",
    throwsError(() => AutoMovieEngineMath.bracketedRoot(square, 0, 2, 1e-12, 1)),
  );
}
