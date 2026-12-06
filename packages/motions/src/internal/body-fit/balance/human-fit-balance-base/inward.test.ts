import { assert, describe, test } from "../../../../../../../tooling/test-runner/src/support/unit";
import { inward } from "./inward";

describe("inward", () => {
  // A 2 m square, counter-clockwise from the origin in (x, z).
  const square = [{ x: 0, z: 0 }, { x: 2, z: 0 }, { x: 2, z: 2 }, { x: 0, z: 2 }];
  const middle = { x: 1, z: 1 };

  test("gives each edge's unit normal toward the middle", () => {
    assert.deepEqual(inward(square, 0, middle), { x: -0, z: 1 });
    assert.deepEqual(inward(square, 1, middle), { x: -1, z: 0 });
    assert.deepEqual(inward(square, 3, middle), { x: 1, z: 0 });
  });

  test("flips the normal when the outline runs the other way", () => {
    const reversed = [...square].reverse();
    for (let k: number = 0; k < reversed.length; ++k) {
      const n = inward(reversed, k, middle);
      const a = reversed[k]!;
      assert.ok(n.x * (middle.x - a.x) + n.z * (middle.z - a.z) > 0);
      assert.equal(Math.hypot(n.x, n.z), 1);
    }
  });
});
