import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { prepareCubicBezierAxis } from "./prepareCubicBezierAxis";

describe("prepareCubicBezierAxis", () => {
  test("is the Bernstein form with control points 0, a, b and 1", () => {
    const a: number = 0.1;
    const b: number = 0.6;
    const axis = prepareCubicBezierAxis(a, b);
    const bernstein = (s: number): number =>
      3 * a * s * (1 - s) ** 2 + 3 * b * s * s * (1 - s) + s ** 3;
    for (const s of [0, 0.25, 0.5, 0.8, 1])
      assert.ok(Math.abs(axis.value(s) - bernstein(s)) <= 1e-15, `at ${s}`);
    // The end slopes are 3a and 3(1 - b).
    assert.ok(Math.abs(axis.slope(0) - 0.3) <= 1e-15);
    assert.ok(Math.abs(axis.slope(1) - 1.2) <= 1e-15);
    const h: number = 1e-6;
    assert.ok(Math.abs(axis.slope(0.4) - (axis.value(0.4 + h) - axis.value(0.4 - h)) / (2 * h)) <= 1e-9);
  });
});
