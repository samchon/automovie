import assert from "node:assert/strict";
import { test } from "vitest";

import { HUMANOID_SURFACE_REGION_TABLE } from "../humanoid-rom/HUMANOID_SURFACE_REGION_TABLE";
import { regionSurfaceRay } from "./regionSurfaceRay";

function unused(): never {
  throw new Error("unused");
}

test("paired dorsal supports follow the actual breadth on each side of a shallow back", (): void => {
  const spine = { x: 0, y: 1.4, z: -0.04 };
  for (const [region, x] of [["backLeft", 0.16], ["backRight", -0.14]] as const) {
    const ray = regionSurfaceRay(HUMANOID_SURFACE_REGION_TABLE[region]!, spine, (start, direction) => {
      assert.equal(start, spine);
      assert.deepEqual(direction, { x: Math.sign(x), y: 0, z: 0 });
      return { ...spine, x };
    });
    assert.deepEqual(ray.origin, { ...spine, x: x / 2 });
    assert.deepEqual(ray.direction, { x: 0, y: 0, z: -1 });
  }
  const rear = { x: 0, y: 0, z: -1 };
  assert.deepEqual(regionSurfaceRay({ direction: rear }, spine, unused), { origin: spine, direction: rear });
});
