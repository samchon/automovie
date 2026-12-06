import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { carryPhysicalIcpPlannerSegments } from "./carryPhysicalIcpPlannerSegments";

describe("carryPhysicalIcpPlannerSegments", () => {
  test("places each sole copy on the floor through the sole's frame", () => {
    // Forward +x from (1, 1): local (x, y) is world (1 + x, 1 - y).
    const carried = carryPhysicalIcpPlannerSegments(
      {
        initialIcp: { x: 2, y: 3 },
        initialCmp: { x: 0, y: 0 },
        finalCmp: { x: -1, y: 1 },
        start: { position: { x: 1, y: 1 }, velocity: { x: 1, y: 2 } },
        end: { position: { x: 0, y: -1 }, velocity: { x: 0, y: 1 } },
      },
      { origin: { x: 1, z: 1 }, forward: { x: 1, z: 0 } },
    );
    assert.deepEqual(carried, {
      initialIcp: { x: 3, z: -2 },
      initialCmp: { x: 1, z: 1 },
      finalCmp: { x: 0, z: 0 },
      start: { position: { x: 2, z: 0 }, velocity: { x: 1, z: -2 } },
      end: { position: { x: 1, z: 2 }, velocity: { x: 0, z: -1 } },
    });
  });
});
