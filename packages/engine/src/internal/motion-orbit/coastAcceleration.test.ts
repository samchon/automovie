import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { coastAcceleration } from "./coastAcceleration";

describe("coastAcceleration", () => {
  test("adds the Hill tide 3n²y and the Coriolis terms ±2n v", () => {
    const n: number = 0.5;
    assert.deepEqual(coastAcceleration({ x: 2, y: 4, z: 6 }, { x: 1, y: 3, z: 5 }, n * n, 2 * n), {
      x: -0.5,
      y: 3 * 0.25 * 4 + 5,
      z: -3,
    });
  });

  test("leaves a body at rest on the target's track in equilibrium", () => {
    assert.deepEqual(coastAcceleration({ x: 0, y: 0, z: 40 }, { x: 0, y: 0, z: 0 }, 1e-6, 2e-3), { x: -0, y: 0, z: -0 });
  });
});
