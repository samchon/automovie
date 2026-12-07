import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { aboutPhysicalShapeBoundsFromFrame } from "./aboutPhysicalShapeBoundsFromFrame";

describe("aboutPhysicalShapeBoundsFromFrame", () => {
  test("bounds a center by its half extents", () => {
    assert.deepEqual(aboutPhysicalShapeBoundsFromFrame({ x: 1, y: 2, z: 3 }, { x: 0.5, y: 1, z: 2 }), {
      min: { x: 0.5, y: 1, z: 1 },
      max: { x: 1.5, y: 3, z: 5 },
    });
  });
});
