import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { wrapJointChartAngle } from "./wrapJointChartAngle";

describe("wrapJointChartAngle", () => {
  test("keeps an angle inside (-pi, pi]", () => {
    assert.equal(wrapJointChartAngle(0.5), 0.5);
    assert.equal(wrapJointChartAngle(-0.5), -0.5);
  });

  test("maps both ends of a half turn to pi", () => {
    assert.equal(wrapJointChartAngle(Math.PI), Math.PI);
    assert.equal(wrapJointChartAngle(-Math.PI), Math.PI);
    assert.ok(Math.abs(wrapJointChartAngle(3 * Math.PI) - Math.PI) < 1e-12);
  });

  test("removes whole turns", () => {
    assert.ok(Math.abs(wrapJointChartAngle(7) - (7 - 2 * Math.PI)) < 1e-12);
    assert.ok(Math.abs(wrapJointChartAngle(-7) - (2 * Math.PI - 7)) < 1e-12);
  });
});
