import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import type { AutoMovieBernsteinGrid64 } from "@automovie/interface";

import { differentiateBernsteinGrid } from "./differentiateBernsteinGrid";

describe("differentiateBernsteinGrid", () => {
  const grid: AutoMovieBernsteinGrid64 = [
    [[0, 0, 0], [0, 1, 0]],
    [[2, 0, 0], [2, 1, 0]],
  ];

  test("differentiates the outer line to its constant rate", () => {
    assert.deepEqual(differentiateBernsteinGrid(grid), [
      [[2, 0, 0], [2, 0, 0]],
    ]);
  });

  test("multiplies the rate by the physical chart scale", () => {
    assert.deepEqual(differentiateBernsteinGrid(grid, 0.5), [
      [[1, 0, 0], [1, 0, 0]],
    ]);
  });

  test("multiplies row differences by the outer degree", () => {
    // Outer quadratic x = s^2 (rows 0, 0, 1): derivative rows 0 and 2.
    assert.deepEqual(
      differentiateBernsteinGrid([[[0, 0, 0]], [[0, 0, 0]], [[1, 0, 0]]]),
      [[[0, 0, 0]], [[2, 0, 0]]],
    );
  });
});
