import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { prepareStepPlannerStride } from "./prepareStepPlannerStride";

describe("prepareStepPlannerStride", () => {
  const stride = prepareStepPlannerStride([
    { speed: 0.5, length: 0.3 },
    { speed: 1.5, length: 0.7 },
    { speed: 3.5, length: 1.1 },
  ]);

  test("clamps speeds at or outside the table to the outer stride lengths", () => {
    assert.equal(stride(0), 0.3);
    assert.equal(stride(0.5), 0.3);
    assert.equal(stride(3.5), 1.1);
    assert.equal(stride(10), 1.1);
  });

  test("interpolates linearly within each speed interval", () => {
    // Midpoint of [0.5, 1.5] -> 0.5 m; quarter way into [1.5, 3.5] -> 0.7 + 0.4 * 0.25 = 0.8 m.
    assert.ok(Math.abs(stride(1.0) - 0.5) <= 1e-15);
    assert.ok(Math.abs(stride(2.0) - 0.8) <= 1e-15);
  });
});
