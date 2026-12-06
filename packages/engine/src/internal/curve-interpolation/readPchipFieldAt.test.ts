import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { readPchipFieldAt } from "./readPchipFieldAt";

describe("readPchipFieldAt", () => {
  // One component: y = x on [0, 1], then 10 + 5 (x - 1) on [1, 2].
  const x: number[] = [0, 1, 2];
  const coefficients: number[][][] = [[[0, 0, 1, 0]], [[0, 0, 5, 10]]];

  test("chooses the right interval at an interior knot", () => {
    assert.deepEqual(readPchipFieldAt(x, coefficients, 1, 0), [10]);
  });

  test("reads the requested derivative order", () => {
    assert.deepEqual(readPchipFieldAt(x, coefficients, 1.5, 1), [5]);
    assert.deepEqual(readPchipFieldAt(x, coefficients, 1.5, 2), [0]);
  });

  test("extrapolates the closest polynomial beyond the support", () => {
    assert.deepEqual(readPchipFieldAt(x, coefficients, 3, 0), [20]);
    assert.deepEqual(readPchipFieldAt(x, coefficients, -1, 0), [-1]);
  });
});
