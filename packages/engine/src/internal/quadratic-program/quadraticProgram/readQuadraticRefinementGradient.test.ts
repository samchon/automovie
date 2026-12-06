import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { readQuadraticRefinementGradient } from "./readQuadraticRefinementGradient";

describe("readQuadraticRefinementGradient", () => {
  test("adds the diagonal Hessian, linear term and weighted multipliers", () => {
    // H x + q = (2·1 + 1, 3·2 − 1) = (3, 5); Aᵀ y = 0.5 (1, 2).
    assert.deepEqual(
      readQuadraticRefinementGradient(
        {
          diagonal: [2, 3],
          linear: [1, -1],
          rows: [{ indices: [0, 1], weights: [1, 2], lower: null, upper: 0 }],
        },
        [1, 2],
        [0.5],
      ),
      [3.5, 6],
    );
  });
});
