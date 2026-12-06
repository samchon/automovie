import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";

import { createConstructionPortBandHermite } from "./createConstructionPortBandHermite";

describe("createConstructionPortBandHermite", () => {
  test("starts at one with flat first and second derivatives", () => {
    assert.deepEqual(createConstructionPortBandHermite(0), [1, -0, -0]);
  });

  test("ends at zero with flat first and second derivatives", () => {
    assert.deepEqual(createConstructionPortBandHermite(1), [0, -0, -0]);
  });

  test("reads the middle and a quarter", () => {
    // W(1/2) = 1/2, W' = -30 s^2 (1 - s)^2, W'' = -60 s (1 - s)(1 - 2 s).
    assert.deepEqual(createConstructionPortBandHermite(0.5), [0.5, -1.875, -0]);
    assert.deepEqual(createConstructionPortBandHermite(0.25), [0.896484375, -1.0546875, -5.625]);
  });

  test("matches the factored weight (1 - s)^3 (1 + 3 s + 6 s^2)", () => {
    const s: number = 0.3;
    assert.ok(Math.abs(createConstructionPortBandHermite(s)[0] - (1 - s) ** 3 * (1 + 3 * s + 6 * s * s)) < 1e-15);
  });

  test("reads derivatives matching central differences", () => {
    const s: number = 0.3;
    const h: number = 1e-4;
    const [, first, second] = createConstructionPortBandHermite(s);
    const plus: number = createConstructionPortBandHermite(s + h)[0];
    const minus: number = createConstructionPortBandHermite(s - h)[0];
    const middle: number = createConstructionPortBandHermite(s)[0];
    assert.ok(Math.abs(first - (plus - minus) / (2 * h)) < 1e-6);
    assert.ok(Math.abs(second - (plus - 2 * middle + minus) / (h * h)) < 1e-5);
  });
});
