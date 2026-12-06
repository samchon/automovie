import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { blendPhysicalIcpPlannerTools } from "./blendPhysicalIcpPlannerTools";

describe("blendPhysicalIcpPlannerTools", () => {
  test("blends position and velocity by the same ratio", () => {
    const a = { position: { x: 0, z: 0 }, velocity: { x: 2, z: -2 } };
    const b = { position: { x: 4, z: 8 }, velocity: { x: 6, z: 2 } };
    assert.deepEqual(blendPhysicalIcpPlannerTools(a, b, 0.5), {
      position: { x: 2, z: 4 },
      velocity: { x: 4, z: 0 },
    });
  });
});
