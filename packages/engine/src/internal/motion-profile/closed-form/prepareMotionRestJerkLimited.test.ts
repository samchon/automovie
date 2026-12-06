import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import type { IMotionRestLayout } from "./IMotionRestLayout";
import { prepareMotionRestJerkLimited } from "./prepareMotionRestJerkLimited";

function close(actual: number, expected: number, message?: string): void {
  assert.ok(Math.abs(actual - expected) < 1e-12, message ?? `${actual} vs ${expected}`);
}

describe("prepareMotionRestJerkLimited", () => {
  test("reaches both caps and cruises: D 10, v 2, a 1, j 1 ramps 1 s in a 3 s phase with 2 s of cruise", () => {
    const layout: IMotionRestLayout = prepareMotionRestJerkLimited(10, 2, 1, 1);
    assert.equal(layout.accelerating, 3);
    assert.equal(layout.cruising, 2);
    assert.equal(layout.peak, 2);
    // Each phase covers half the peak rate times its length: 2 * 3 / 2 = 3.
    close(layout.phase(3).value, 3);
    // The jerk ramp's closed form at its end: j t^3 / 6, j t^2 / 2, j t.
    close(layout.phase(1).value, 1 / 6);
    close(layout.phase(1).rate, 1 / 2);
  });

  test("keeps value, rate and acceleration continuous across both ramp boundaries", () => {
    const layout: IMotionRestLayout = prepareMotionRestJerkLimited(10, 2, 1, 1);
    for (const knot of [1, 2]) {
      const before = layout.phase(knot - 1e-9);
      const after = layout.phase(knot);
      assert.ok(Math.abs(before.value - after.value) < 1e-8);
      assert.ok(Math.abs(before.rate - after.rate) < 1e-8);
      assert.ok(Math.abs(before.acceleration - after.acceleration) < 1e-8);
    }
  });

  test("ramps sqrt(v / j) twice when the rate cap comes before the acceleration cap", () => {
    const layout: IMotionRestLayout = prepareMotionRestJerkLimited(10, 1, 2, 1);
    assert.equal(layout.accelerating, 2);
    assert.equal(layout.peak, 1);
    assert.equal(layout.cruising, 8);
  });

  test("solves a (Ta - Tj) Ta = D when no cruise is left but the acceleration cap is reached", () => {
    const layout: IMotionRestLayout = prepareMotionRestJerkLimited(4, 2, 1, 1);
    assert.equal(layout.cruising, 0);
    close(layout.accelerating, (1 + Math.sqrt(17)) / 2);
    close(layout.peak * layout.accelerating, 4);
    close(2 * layout.phase(layout.accelerating).value, 4);
    assert.ok(layout.peak < 2);
  });

  test("ramps cbrt(D / 2j) twice for a short move, covering 2 j Tj^3", () => {
    const layout: IMotionRestLayout = prepareMotionRestJerkLimited(0.1, 2, 1, 1);
    const ramp: number = Math.cbrt(0.05);
    assert.equal(layout.cruising, 0);
    close(layout.accelerating, 2 * ramp);
    close(layout.peak, ramp * ramp);
    close(2 * layout.phase(layout.accelerating).value, 0.1);
  });
});
