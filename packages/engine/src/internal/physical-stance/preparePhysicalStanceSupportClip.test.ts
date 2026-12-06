import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { preparePhysicalStanceSupportClip } from "./preparePhysicalStanceSupportClip";

describe("preparePhysicalStanceSupportClip", () => {
  test("returns the convex hull of the clipped half", () => {
    const clip = preparePhysicalStanceSupportClip();
    const square = [
      { x: 0, y: 0, z: 0 },
      { x: 2, y: 0, z: 0 },
      { x: 2, y: 0, z: 2 },
      { x: 0, y: 0, z: 2 },
    ];
    // The diagonal x + z >= 2 keeps the triangle (2,0), (2,2), (0,2).
    const kept = clip(square, { x: 1, y: 0, z: 1 }, { x: 1, y: 0, z: 1 });
    const key = (p: { x: number; z: number }) => `${p.x},${p.z}`;
    assert.deepEqual(kept.map(key).sort(), ["0,2", "2,0", "2,2"]);
  });
});
