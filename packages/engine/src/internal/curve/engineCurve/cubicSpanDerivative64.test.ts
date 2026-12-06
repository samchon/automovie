import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { cubicSpanDerivative64 } from "./cubicSpanDerivative64";

describe("cubicSpanDerivative64", () => {
  test("reads 3 sum of Bernstein-weighted control differences", () => {
    const derivative = cubicSpanDerivative64([
      [0, 0, 0],
      [0, 2, 0],
      [5, 2, 0],
      [5, 0, 1],
    ]);
    assert.deepEqual(derivative(0), [0, 6, 0]);
    assert.deepEqual(derivative(1), [0, -6, 3]);
    // At 1/2: 3 (D0 + 2 D1 + D2) / 4 with D = (0,2,0), (5,0,0), (0,-2,1).
    assert.deepEqual(derivative(0.5), [7.5, 0, 0.75]);
  });

  test("refuses an overflowing control difference", () => {
    const max: number = Number.MAX_VALUE;
    assert.throws(
      () =>
        cubicSpanDerivative64([
          [-max, 0, 0],
          [max, 0, 0],
          [max, 0, 0],
          [max, 0, 0],
        ]),
      /Cubic speed integration overflow/,
    );
  });
});
