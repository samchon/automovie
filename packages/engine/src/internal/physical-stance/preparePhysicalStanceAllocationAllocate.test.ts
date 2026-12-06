import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { preparePhysicalStanceAllocationAllocate } from "./preparePhysicalStanceAllocationAllocate";

describe("preparePhysicalStanceAllocationAllocate", () => {
  test("clips the room away from the reference with a prepared hull", () => {
    // The capture point at x = 0.2 inside the shrunken square leaves the
    // strip x >= 0.2, whose nearest point to the wanted (0, 0, 0.1) is (0.2, 0, 0.1).
    const square = (half: number) => [
      { x: -half, y: 0, z: -half },
      { x: half, y: 0, z: -half },
      { x: half, y: 0, z: half },
      { x: -half, y: 0, z: half },
    ];
    const out = preparePhysicalStanceAllocationAllocate()({
      capture: { x: 0.2, y: 0, z: 0 },
      reference: { x: 0, y: 0, z: 0 },
      command: { x: 0, y: 0, z: 0 },
      offset: { x: 0, y: 0, z: 0.1 },
      support: square(1),
      shrunken: square(0.5),
    });
    assert.ok(Math.abs(out.pressure.x - 0.2) < 1e-12 && Math.abs(out.pressure.z - 0.1) < 1e-12, JSON.stringify(out.pressure));
  });
});
