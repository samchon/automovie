import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { differentiateBernsteinVector } from "./differentiateBernsteinVector";

describe("differentiateBernsteinVector", () => {
  test("multiplies control differences by the degree and chart factor", () => {
    // d/dt of x = 2t, y = 4t(1 - t) is (2, 4 - 8t): Bernstein [(2, 4), (2, -4)].
    const c: [number, number, number][] = [[0, 0, 0], [1, 2, 0], [2, 0, 0]];
    assert.deepEqual(differentiateBernsteinVector(c), [[2, 4, 0], [2, -4, 0]]);
    assert.deepEqual(differentiateBernsteinVector(c, 0.5), [[1, 2, 0], [1, -2, 0]]);
  });

  test("returns no coefficient for a constant", () => {
    assert.deepEqual(differentiateBernsteinVector([[1, 2, 3]]), []);
  });
});
