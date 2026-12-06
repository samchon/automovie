import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { nclose } from "../../../../../tooling/test-runner/src/support/numeric/nclose";
import { vehiclePrepareRate } from "./vehiclePrepareRate";

describe("vehiclePrepareRate", () => {
  test("rolls every wheel at the trajectory point's speed on a straight", () => {
    assert.equal(vehiclePrepareRate(1.2, { x: 0.7, y: 0, z: 1.4 })(0), 1);
  });

  test("scales by the wheel's distance to the turn centre over the path radius", () => {
    const rear: number = 1;
    const curvature: number = 0.25;
    const centre: { x: number; z: number } = { x: Math.sqrt(16 - 1), z: -rear };
    const wheel: { x: number; y: number; z: number } = { x: 0.8, y: 0, z: 1.5 };
    const expected: number = Math.hypot(centre.x - wheel.x, centre.z - wheel.z) * curvature;
    assert.ok(nclose(vehiclePrepareRate(rear, wheel)(curvature), expected, 1e-12));
    assert.ok(nclose(vehiclePrepareRate(rear, { x: 0, y: 0, z: -rear })(curvature), centre.x * curvature, 1e-12));
  });
});
