import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { column } from "./column";

describe("column", () => {
  test("is the axis cross the lever, per degree", () => {
    // z x (2, 0, 0) = (0, 2, 0) per radian.
    const c = column({ x: 0, y: 0, z: 1 }, { x: 2, y: 0, z: 0 });
    assert.ok(Math.abs(c.x) <= 1e-15 && Math.abs(c.z) <= 1e-15);
    assert.ok(Math.abs(c.y - (2 * Math.PI) / 180) <= 1e-15);
  });

  test("vanishes for a lever along the axis", () => {
    assert.deepEqual(column({ x: 0, y: 1, z: 0 }, { x: 0, y: 3, z: 0 }), { x: 0, y: 0, z: 0 });
  });
});
