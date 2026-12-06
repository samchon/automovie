import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { readPchipSplineAt } from "./readPchipSplineAt";

describe("readPchipSplineAt", () => {
  // y = x on [0, 1], then 10 + 5 (x - 1) on [1, 2].
  const xs: number[] = [0, 1, 2];
  const coefficients: number[][] = [
    [0, 0, 1, 0],
    [0, 0, 5, 10],
  ];

  test("evaluates the interval holding the coordinate", () => {
    assert.equal(readPchipSplineAt(xs, coefficients, 0.5, false), 0.5);
    assert.equal(readPchipSplineAt(xs, coefficients, 1.5, false), 12.5);
    assert.equal(readPchipSplineAt(xs, coefficients, 1.5, true), 5);
  });

  test("chooses the right interval at an interior knot", () => {
    assert.equal(readPchipSplineAt(xs, coefficients, 1, false), 10);
  });

  test("refuses coordinates outside the closed range", () => {
    for (const x of [-1e-9, 2 + 1e-9])
      assert.throws(() => readPchipSplineAt(xs, coefficients, x, false), /^Error: Outside scalar spline coordinate range$/);
  });
});
