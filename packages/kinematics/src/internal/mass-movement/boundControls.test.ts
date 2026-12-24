import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { boundControls } from "./boundControls";
import { readControls } from "./readControls";

describe("The bound of a polynomial by its control numbers", (): void => {
  test("it is never passed, wherever the greatest value lies", (): void => {
    // The last one is greatest between the quarters, and the first one changes its sign.
    for (const controls of [[0, 3, -4, 1, 0], [0, 1, 0, 0, 0], [0, 0, 0, 0, 5, 0, 0], [2, -1, 0.5], [-7], [0, 2.4, -0.3, -0.1, 0]]) {
      const bound: number = boundControls(controls);
      for (let step: number = 0; step <= 1000; step += 1) assert.ok(Math.abs(readControls(controls, step / 1000)) <= bound + 1e-12);
    }
  });

  test("it lies near the greatest value", (): void => {
    // `s (1 - s)` is greatest in the middle, where it is cut, and `s^2 (1 - s)` is 4/27 at two thirds.
    assert.ok(Math.abs(boundControls([0, 0.5, 0]) - 0.25) < 1e-12);
    assert.ok(boundControls([0, 0, 1 / 3, 0]) < 1.06 * (4 / 27));
    assert.equal(boundControls([0, 0, 0]), 0);
  });
});
