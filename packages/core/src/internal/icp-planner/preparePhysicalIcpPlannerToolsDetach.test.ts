import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { preparePhysicalIcpPlannerToolsDetach } from "./preparePhysicalIcpPlannerToolsDetach";

describe("preparePhysicalIcpPlannerToolsDetach", () => {
  test("places a frame state in the world for a +x frame", () => {
    // Forward +x puts left at -z.
    const detach = preparePhysicalIcpPlannerToolsDetach({ origin: { x: 1, z: 1 }, forward: { x: 1, z: 0 } });
    assert.deepEqual(detach({ position: { x: 2, y: 3 }, velocity: { x: 1, y: 2 } }), {
      position: { x: 3, z: -2 },
      velocity: { x: 1, z: -2 },
    });
  });
});
