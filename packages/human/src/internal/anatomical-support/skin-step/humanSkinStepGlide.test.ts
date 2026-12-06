import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { humanSkinStepGlide } from "./humanSkinStepGlide";

const TOLERANCE: number = 1e-12;

describe("humanSkinStepGlide", () => {
  test("holds 0 below the step, 1 above it and one half at its middle", () => {
    assert.equal(humanSkinStepGlide(-3), 0);
    assert.equal(humanSkinStepGlide(0), 0);
    assert.equal(humanSkinStepGlide(1), 1);
    assert.equal(humanSkinStepGlide(4), 1);
    near(humanSkinStepGlide(0.5), 0.5);
  });

  test("is point-symmetric about the middle", () => {
    for (const x of [0.01, 0.1, 0.2, 0.3, 0.45])
      near(humanSkinStepGlide(1 - x), 1 - humanSkinStepGlide(x));
  });

  test("rises monotonically with a continuous slope, flat at both ends", () => {
    const step: number = 1e-6;
    let previous: number = 0;
    for (let k: number = 1; k <= 1000; k++) {
      const value: number = humanSkinStepGlide(k / 1000);
      assert.ok(value >= previous, `${k}`);
      previous = value;
    }
    const slope = (x: number): number =>
      (humanSkinStepGlide(x + step) - humanSkinStepGlide(x - step)) / (2 * step);
    assert.ok(Math.abs(slope(step)) <= 1e-6);
    // No slope jump anywhere: neighbouring central slopes agree.
    for (let k: number = 1; k < 200; k++) {
      const x: number = k / 200;
      assert.ok(Math.abs(slope(x) - slope(x + 1e-4)) <= 1e-2, `slope jump near ${x}`);
    }
  });
});

function near(actual: number, expected: number): void {
  assert.ok(Math.abs(actual - expected) <= TOLERANCE, `${actual} vs ${expected}`);
}
