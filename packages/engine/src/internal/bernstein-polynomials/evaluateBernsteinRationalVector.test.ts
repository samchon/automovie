import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import type { IAutoMovieRationalBernsteinVector64 } from "@automovie/interface";

import { evaluateBernsteinRationalVector } from "./evaluateBernsteinRationalVector";

describe("evaluateBernsteinRationalVector", () => {
  // N = (2t, 0, 0), Q = 1 + 2t.
  const r: IAutoMovieRationalBernsteinVector64 = {
    numerator: [[0, 0, 0], [2, 0, 0]],
    denominator: [1, 3],
  };

  test("evaluates the quotient", () => {
    // At t = 1/2: 1 / 2.
    assert.deepEqual(evaluateBernsteinRationalVector(r, 0.5), [0.5, 0, 0]);
  });

  test("evaluates the quotient rule derivative", () => {
    // (N'Q - NQ') / Q^2 = (2 * 2 - 1 * 2) / 4 at t = 1/2.
    assert.deepEqual(evaluateBernsteinRationalVector(r, 0.5, true), [0.5, 0, 0]);
  });

  test("rejects a nonpositive denominator", () => {
    assert.throws(
      () =>
        evaluateBernsteinRationalVector(
          { numerator: [[1, 0, 0]], denominator: [1, -1] },
          0.5,
        ),
      /Nonpositive actual rational denominator/,
    );
  });
});
