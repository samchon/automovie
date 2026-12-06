import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { distance } from "./distance";

describe("distance", () => {
  test("reads a 3-4-12 difference as 13", () => {
    assert.equal(distance({ x: 3, y: 4, z: 12 }, { x: 0, y: 0, z: 0 }), 13);
    assert.equal(distance({ x: 1, y: 1, z: 1 }, { x: 1, y: 1, z: 1 }), 0);
  });

  test("keeps the norm of differences whose squares overflow or underflow", () => {
    // Within one rounding of the closed-form 3-4-5 norm.
    const huge: number = distance({ x: 3e200, y: 4e200, z: 0 }, { x: 0, y: 0, z: 0 });
    assert.ok(Math.abs(huge - 5e200) <= 5e200 * 2 ** -52);
    const tiny: number = distance({ x: 3e-200, y: 4e-200, z: 0 }, { x: 0, y: 0, z: 0 });
    assert.ok(Math.abs(tiny - 5e-200) <= 5e-200 * 2 ** -52);
  });
});
