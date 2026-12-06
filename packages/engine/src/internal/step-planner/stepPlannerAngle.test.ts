import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { stepPlannerAngle } from "./stepPlannerAngle";

describe("stepPlannerAngle", () => {
  test("keeps an angle inside a half turn", () => {
    assert.equal(stepPlannerAngle(0.7), 0.7);
    assert.equal(stepPlannerAngle(-2), -2);
  });

  test("wraps an angle past a half turn the short way", () => {
    assert.ok(Math.abs(stepPlannerAngle(4) - (4 - 2 * Math.PI)) < 1e-12);
    assert.ok(Math.abs(stepPlannerAngle(-7) - (-7 + 2 * Math.PI)) < 1e-12);
  });
});
