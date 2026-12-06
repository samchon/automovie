import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { bakeMotionPath } from "./bakeMotionPath";
import { straightSegment } from "./catmull-rom-segment/straightSegment";
import { closingTwist } from "./closingTwist";

describe("closingTwist", () => {
  test("is no turn around a level loop, whose carried frame returns to itself", () => {
    const square = [{ x: 0, y: 0, z: 0 }, { x: 0, y: 0, z: 2 }, { x: 2, y: 0, z: 2 }, { x: 2, y: 0, z: 0 }];
    const bake = bakeMotionPath(square.map((point, i) => straightSegment(point, square[(i + 1) % 4]!)), { x: 0, y: 1, z: 0 });
    const radians: number = (closingTwist(bake) * Math.PI) / 180;
    assert.ok(Math.abs(Math.sin(radians)) < 1e-12 && Math.cos(radians) > 0);
  });
});
