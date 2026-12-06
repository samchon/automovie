import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { prepareCubicBezierEasing } from "./prepareCubicBezierEasing";

describe("prepareCubicBezierEasing", () => {
  test("is the identity for control points on the diagonal", () => {
    const ease = prepareCubicBezierEasing([0, 0, 1, 1]);
    for (const ratio of [0.1, 0.3, 0.5, 0.85])
      assert.ok(Math.abs(ease(ratio) - ratio) <= 1e-5, `at ${ratio}`);
  });

  test("solves x(s) for the ratio and reads y(s) on a curve with a flat x", () => {
    // [1, 0, 0, 1]: x = 3s - 6s^2 + 4s^3 and y = 3s^2 - 2s^3; at s = 0.3,
    // x = 0.468 and y = 0.216.
    const ease = prepareCubicBezierEasing([1, 0, 0, 1]);
    assert.ok(Math.abs(ease(0.468) - 0.216) <= 1e-4, `${ease(0.468)}`);
    assert.ok(Math.abs(ease(0.5) - 0.5) <= 1e-12);
  });

  test("clamps the ratio and keeps the ends", () => {
    const ease = prepareCubicBezierEasing([0.42, 0, 0.58, 1]);
    assert.equal(ease(-1), 0);
    assert.equal(ease(0), 0);
    assert.ok(Math.abs(ease(1) - 1) <= 1e-12);
    assert.ok(Math.abs(ease(3) - 1) <= 1e-12);
  });
});
