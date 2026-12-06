import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { prepareJointChartCompose } from "./prepareJointChartCompose";
import { prepareJointChartLed } from "./prepareJointChartLed";

describe("prepareJointChartLed", () => {
  const compose = prepareJointChartCompose(["x", "y", "z"]);

  test("reads only the last axis's twist when the last axis leads", () => {
    const read = prepareJointChartLed(["x", "y", "z"], 2)(compose([0, 0, 0.4]));
    assert.equal(read[0], 0);
    assert.equal(read[1], 0);
    assert.ok(Math.abs(read[2]! - 0.4) < 1e-12);
  });

  test("splits the middle axis's swing from the last axis's twist when the middle axis leads", () => {
    const read = prepareJointChartLed(["x", "y", "z"], 1)(compose([0, 0.3, 0.5]));
    assert.equal(read[0], 0);
    assert.ok(Math.abs(read[1]! - 0.3) < 1e-12);
    assert.ok(Math.abs(read[2]! - 0.5) < 1e-12);
  });

  test("wraps a twist past a half turn", () => {
    const read = prepareJointChartLed(["x", "y", "z"], 2)(compose([0, 0, 3.5]));
    assert.ok(Math.abs(read[2]! - (3.5 - 2 * Math.PI)) < 1e-12);
  });
});
