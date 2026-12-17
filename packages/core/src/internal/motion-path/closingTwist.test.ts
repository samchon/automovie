import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { bakeMotionPath } from "./bakeMotionPath";
import { straightSegment } from "./catmull-rom-segment/straightSegment";
import { closingTwist } from "./closingTwist";

describe("closingTwist", () => {
  test("is no turn around a level loop, whose carried frame returns to itself", () => {
    const square = [{ x: 0, y: 0, z: 0 }, { x: 0, y: 0, z: 2 }, { x: 2, y: 0, z: 2 }, { x: 2, y: 0, z: 0 }];
    const bake = bakeMotionPath(square.map((point, i) => straightSegment(point, square[(i + 1) % 4]!)), { x: 0, y: 1, z: 0 });
    // A whole turn would also return the frame, and roll a car over on the way.
    assert.ok(Math.abs(closingTwist(bake)) < 1e-12);
  });
});
