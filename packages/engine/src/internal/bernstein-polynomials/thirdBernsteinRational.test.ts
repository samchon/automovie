import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import type { IAutoMovieRationalBernsteinVector64 } from "@automovie/interface";

import { thirdBernsteinRational } from "./thirdBernsteinRational";

describe("thirdBernsteinRational", () => {
  test("cuts numerator and denominator at the same parameters", () => {
    const thirds: IAutoMovieRationalBernsteinVector64[] =
      thirdBernsteinRational({
        numerator: [[0, 0, 0], [0, 0, 0]],
        denominator: [2, 2],
      });
    assert.deepEqual(thirds, [
      { numerator: [[0, 0, 0], [0, 0, 0]], denominator: [2, 2] },
      { numerator: [[0, 0, 0], [0, 0, 0]], denominator: [2, 2] },
      { numerator: [[0, 0, 0], [0, 0, 0]], denominator: [2, 2] },
    ]);
  });

  test("keeps the quotient's value at every cut", () => {
    // N = (6t, 0, 0), Q = 1 + t: N/Q at t = 1/3 is 1.5, at t = 2/3 is 2.4.
    const [first, second] = thirdBernsteinRational({
      numerator: [[0, 0, 0], [6, 0, 0]],
      denominator: [1, 2],
    });
    const ratio = (n: number, q: number): number => n / q;
    assert.ok(
      Math.abs(
        ratio(first!.numerator[1]![0], first!.denominator[1]!) - 1.5,
      ) <= 4 * Number.EPSILON,
    );
    assert.ok(
      Math.abs(
        ratio(second!.numerator[1]![0], second!.denominator[1]!) - 2.4,
      ) <= 8 * Number.EPSILON,
    );
  });
});
