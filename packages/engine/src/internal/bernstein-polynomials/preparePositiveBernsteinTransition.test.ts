import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { preparePositiveBernsteinTransition } from "./preparePositiveBernsteinTransition";

describe("preparePositiveBernsteinTransition", () => {
  test("holds both values with unit weights when the slopes vanish", () => {
    assert.deepEqual(preparePositiveBernsteinTransition(1, 2, 0, 0), {
      numerator: [1, 1, 2, 2],
      denominator: [1, 1, 1, 1],
    });
  });

  test("weights the inner controls to meet the end slopes", () => {
    // A rational cubic with unit end weights starts with slope 3 w1 (P1 - P0)
    // and ends with slope 3 w2 (P3 - P2). Rising slopes of one put P1 = 2,
    // P2 = 1 and w1 = w2 = 1/3.
    assert.deepEqual(preparePositiveBernsteinTransition(1, 2, 1, 1), {
      numerator: [1, 2 / 3, 1 / 3, 2],
      denominator: [1, 1 / 3, 1 / 3, 1],
    });
  });

  test("halves or doubles the inner control for a falling slope", () => {
    // P1 = a / 2 and P2 = 2b give w1 = -1 / (3(-1/2)) = 2/3 for a = 1,
    // and w2 = -1 / (3(2 - 4)) = 1/6 for b = 2.
    assert.deepEqual(preparePositiveBernsteinTransition(1, 2, -1, -1), {
      numerator: [1, 1 / 3, 4 / 6, 2],
      denominator: [1, 2 / 3, 1 / 6, 1],
    });
  });

  test("rejects a nonpositive endpoint", () => {
    assert.throws(
      () => preparePositiveBernsteinTransition(0, 1, 0, 0),
      /Positive transition endpoints required/,
    );
  });
});
