import { AutoMovieEngineIllinois } from "@automovie/engine";
import type { IAutoMovieRootSearch } from "@automovie/interface";
import { TestValidator } from "../../../../test/src/support/TestValidator";

/**
 * `AutoMovieEngineIllinois.root(f, a, b, tolerance, iterations)` finds a root
 * inside a sign-changing bracket by regula falsi with the Illinois halving
 * (Dowell and Jarratt 1971).
 *
 * Scenarios:
 *
 * 1. The function x^2 - 2 on [0, 2] and on [2, 0] gives sqrt 2 within 1e-12.
 * 2. The function exp(x) - 2 on [0, 5], where plain regula falsi keeps one end for
 *    hundreds of steps, reaches ln 2 with |f| <= 1e-12 within 20 steps (13
 *    suffice).
 * 3. An end at a root is returned as it is; ends of one sign give null; zero steps
 *    return the first end.
 * 4. `search` takes the same steps for a function that always reads, giving
 *    `root`'s result as a success. A function with no reading at the end 2
 *    refuses with `evaluation` at 2. One with no reading inside stops at its
 *    first chord point, 1 for x^2 - 2 on [0, 2] (chord from -2 to 2), after
 *    reading only 0, 2 and 1. Same-sign ends refuse with `bracket`.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names bracket order, stagnation control, budget and endpoint decisions.
 * @evidence contracts/development/testing.md#behavioral-verification Finds roots of the actual quadratic and exponential functions with the public solver and observes its bracket and exhausted-step limits.
 * @evidence contracts/development/testing.md#independent-expectations The written functions have roots √2 and ln(2). Endpoint roots and same-sign bounds are identified directly from their function values.
 */
export function test_engine_geometry_illinois_root(): void {
  function square(x: number): number {
    return x * x - 2;
  }

  // 1.
  for (const [a, b] of [
    [0, 2],
    [2, 0],
  ] satisfies [number, number][])
    TestValidator.predicate(
      `[${a}, ${b}]`,
      Math.abs(
        AutoMovieEngineIllinois.root(square, a, b, 1e-14, 100)! - Math.SQRT2,
      ) <= 1e-12,
    );

  // 2.
  function steep(x: number): number {
    return Math.exp(x) - 2;
  }
  const root: number | null = AutoMovieEngineIllinois.root(
    steep,
    0,
    5,
    1e-12,
    20,
  );
  TestValidator.predicate(
    "stagnation",
    root !== null &&
      Math.abs(steep(root)) <= 1e-12 &&
      Math.abs(root - Math.LN2) <= 1e-12,
  );

  // 3.
  TestValidator.equals(
    "ends",
    [
      AutoMovieEngineIllinois.root(
        (x: number): number => x - 1,
        1,
        3,
        1e-12,
        10,
      ),
      AutoMovieEngineIllinois.root(
        (x: number): number => x - 3,
        1,
        3,
        1e-12,
        10,
      ),
      AutoMovieEngineIllinois.root(
        (x: number): number => x * x + 1,
        -1,
        1,
        1e-12,
        10,
      ),
      AutoMovieEngineIllinois.root(square, 0, 2, 1e-12, 0),
    ],
    [1, 3, null, 0],
  );

  // 4.
  const searched: IAutoMovieRootSearch = AutoMovieEngineIllinois.search(
    square,
    0,
    2,
    1e-14,
    100,
  );
  TestValidator.equals("search keeps the root's steps", searched, {
    success: true,
    value: AutoMovieEngineIllinois.root(square, 0, 2, 1e-14, 100)!,
  });
  const asked: number[] = [];
  TestValidator.equals(
    "unread arguments and same-sign ends",
    [
      AutoMovieEngineIllinois.search(
        (x: number): number | null => (x === 2 ? null : square(x)),
        0,
        2,
        1e-12,
        10,
      ),
      AutoMovieEngineIllinois.search(
        (x: number): number | null => {
          asked.push(x);
          return x === 0 || x === 2 ? square(x) : null;
        },
        0,
        2,
        1e-12,
        10,
      ),
      AutoMovieEngineIllinois.search(
        (x: number): number | null => x * x + 1,
        -1,
        1,
        1e-12,
        10,
      ),
    ],
    [
      { success: false, type: "evaluation", at: 2 },
      { success: false, type: "evaluation", at: 1 },
      { success: false, type: "bracket" },
    ],
  );
  TestValidator.equals("an unread argument stops the search", asked, [0, 2, 1]);
}
