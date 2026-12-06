import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { straddled } from "./straddled";

describe("straddled", () => {
  function near(actual: { out: number; up: number; forward: number }, expected: { out: number; up: number; forward: number }): void {
    for (const axis of ["out", "up", "forward"] as const)
      assert.ok(Math.abs(actual[axis] - expected[axis]) < 1e-12, `${axis}: ${actual[axis]} vs ${expected[axis]}`);
  }

  test("points a hanging straight leg straight down", () => {
    assert.deepEqual(straddled([0, 0, 0]), { out: 0, up: -1, forward: 0 });
  });

  test("points a leg flexed level straight forward", () => {
    near(straddled([90, 0, 0]), { out: 0, up: 0, forward: 1 });
  });

  test("weighs the shin at half the thigh along a bent knee", () => {
    // Thigh level ahead (1, 0) plus half a shin hanging down (0, -0.5).
    const length: number = Math.hypot(1, 0.5);
    near(straddled([90, 90, 0]), { out: 0, up: -0.5 / length, forward: 1 / length });
  });

  test("swings a hanging leg outward by its abduction", () => {
    near(straddled([0, 0, 90]), { out: 1, up: 0, forward: 0 });
    const half: number = Math.SQRT1_2;
    near(straddled([0, 0, 45]), { out: half, up: -half, forward: 0 });
  });

  test("always returns a unit direction", () => {
    for (const legs of [[30, 60, 20], [110, 20, -15], [-20, 0, 5]] as const) {
      const { out, up, forward } = straddled(legs);
      assert.ok(Math.abs(Math.hypot(out, up, forward) - 1) < 1e-12, legs.join(","));
    }
  });
});
