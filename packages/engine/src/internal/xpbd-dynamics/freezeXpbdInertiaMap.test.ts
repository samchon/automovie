import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { freezeXpbdInertiaMap } from "./freezeXpbdInertiaMap";

describe("freezeXpbdInertiaMap", () => {
  test("writes a linear map's images of the axes as row-major columns", () => {
    const map = (v: { x: number; y: number; z: number }) => ({
      x: 1 * v.x + 2 * v.y + 3 * v.z,
      y: 4 * v.x + 5 * v.y + 6 * v.z,
      z: 7 * v.x + 8 * v.y + 9 * v.z,
    });
    assert.deepEqual(freezeXpbdInertiaMap(map), [1, 2, 3, 4, 5, 6, 7, 8, 9]);
  });
});
