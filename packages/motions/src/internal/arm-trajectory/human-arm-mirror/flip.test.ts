import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { flip } from "./flip";

describe("flip", () => {
  test("reflects a point across the x = 0 plane, keeping y and z", () => {
    assert.deepStrictEqual(flip({ x: 0.3, y: -1.2, z: 2 }), { x: -0.3, y: -1.2, z: 2 });
  });

  test("is its own inverse, signed zero included", () => {
    for (const p of [{ x: 1.5, y: 2, z: -3 }, { x: 0, y: 0, z: 0 }, { x: -0, y: 1, z: 1 }])
      assert.deepStrictEqual(flip(flip(p)), p);
    assert.ok(Object.is(flip({ x: 0, y: 0, z: 0 }).x, -0));
  });
});
