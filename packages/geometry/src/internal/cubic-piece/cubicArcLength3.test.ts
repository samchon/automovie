import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { cubicArcLength3 } from "./cubicArcLength3";

describe("cubicArcLength3", (): void => {
  test("measures a straight line of three components", (): void => {
    // (1 + 3u, -2 + 4u, 5 + 12u) on [0, 2] runs at 13.
    assert.ok(Math.abs(cubicArcLength3([1, 3, 0, 0], 0, [-2, 4, 0, 0], 0, [5, 12, 0, 0], 0, 0, 2) - 26) < 1e-12);
  });

  test("measures a cubic whose speed is a polynomial", (): void => {
    // (u - u^3 / 3, u^2, 0) runs at 1 + u^2, so its length over [0, t] is t + t^3 / 3.
    const x: number[] = [0, 1, 0, -1 / 3];
    const y: number[] = [0, 0, 1, 0];
    const z: number[] = [0, 0, 0, 0];
    assert.ok(Math.abs(cubicArcLength3(x, 0, y, 0, z, 0, 0, 1) - 4 / 3) < 1e-15 * 4);
    assert.ok(Math.abs(cubicArcLength3(x, 0, y, 0, z, 0, 1, 3) - (12 - 4 / 3)) < 1e-14 * 4);
  });
});
