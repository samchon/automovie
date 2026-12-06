import { assert, describe, it } from "../../../../../tooling/test-runner/src/support/unit";
import { applyTransform } from "./applyTransform";

describe("applyTransform", () => {
  it("scales, then rotates, then translates", () => {
    // (1, 1, 0) scaled by (2, 3, 1) is (2, 3, 0); a quarter turn about Z maps
    // it to (-3, 2, 0); the translation adds (1, 0, 5).
    const p = applyTransform(
      {
        translation: { x: 1, y: 0, z: 5 },
        rotation: { x: 0, y: 0, z: Math.SQRT1_2, w: Math.SQRT1_2 },
        scale: { x: 2, y: 3, z: 1 },
      },
      { x: 1, y: 1, z: 0 },
    );
    for (const [actual, expected] of [[p.x, -2], [p.y, 2], [p.z, 5]] as const)
      assert.ok(Math.abs(actual - expected) <= 1e-14, `${actual} vs ${expected}`);
  });
});
