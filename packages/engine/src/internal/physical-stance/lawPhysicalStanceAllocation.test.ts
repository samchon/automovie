import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { lawPhysicalStanceAllocation } from "./lawPhysicalStanceAllocation";

describe("lawPhysicalStanceAllocation", () => {
  // The capture law xi + k (xi - r) with gain 0.8.
  test("leads the capture point away from its reference by the gain", () => {
    const p = lawPhysicalStanceAllocation({ x: 1, y: 0, z: 1 }, { x: 0, y: 0, z: 0.5 });
    assert.ok(Math.abs(p.x - 1.8) < 1e-15 && p.y === 0 && Math.abs(p.z - 1.4) < 1e-15);
  });

  test("adds a horizontal bias", () => {
    const p = lawPhysicalStanceAllocation({ x: 0, y: 0, z: 0 }, { x: 0, y: 0, z: 0 }, { x: 0.1, z: -0.2 });
    assert.deepEqual(p, { x: 0.1, y: 0, z: -0.2 });
  });
});
