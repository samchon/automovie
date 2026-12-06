import { assert, describe, it } from "../../../../../tooling/test-runner/src/support/unit";
import { prepareLocal } from "./prepareLocal";

describe("prepareLocal", () => {
  it("expresses a world point in a moved, turned frame", () => {
    // The frame sits at (1, 2, 0) turned a quarter about Z; the world point
    // (1, 3, 0) lies one unit along world Y from it, which is local +X.
    const local = prepareLocal({
      position: { x: 1, y: 2, z: 0 },
      rotation: { x: 0, y: 0, z: Math.SQRT1_2, w: Math.SQRT1_2 },
    })({ x: 1, y: 3, z: 0 });
    for (const [actual, expected] of [[local.x, 1], [local.y, 0], [local.z, 0]] as const)
      assert.ok(Math.abs(actual - expected) <= 1e-15, `${actual} vs ${expected}`);
  });
});
