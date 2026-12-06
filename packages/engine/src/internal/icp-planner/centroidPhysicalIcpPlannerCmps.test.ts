import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { centroidPhysicalIcpPlannerCmps } from "./centroidPhysicalIcpPlannerCmps";

describe("centroidPhysicalIcpPlannerCmps", () => {
  test("places the sole polygon's area centroid on the floor", () => {
    // Local centroid (1, 0) from origin (1, 1) along +x is world (2, 1).
    const c = centroidPhysicalIcpPlannerCmps({
      side: "left",
      frame: { origin: { x: 1, z: 1 }, forward: { x: 1, z: 0 } },
      polygon: [{ x: 2, y: 1 }, { x: 0, y: -1 }, { x: 2, y: -1 }, { x: 0, y: 1 }],
    });
    assert.ok(Math.abs(c.x - 2) < 1e-12 && Math.abs(c.z - 1) < 1e-12);
  });
});
