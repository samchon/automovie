import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { nclose } from "../../../../../../tooling/test-runner/src/support/numeric/nclose";
import { perpendicular } from "./perpendicular";

describe("perpendicular", () => {
  test("crosses with +X unless the direction lies near it, then with +Y", () => {
    assert.deepEqual(perpendicular({ x: 0, y: 0, z: 2 }), { x: 0, y: 1, z: 0 });
    assert.deepEqual(perpendicular({ x: 3, y: 0, z: 0 }), { x: 0, y: 0, z: 1 });
  });

  test("returns a unit vector normal to any nonzero direction", () => {
    for (const d of [{ x: 1, y: 2, z: 3 }, { x: -5, y: 0.1, z: 0 }, { x: 0, y: -1e-9, z: 4 }]) {
      const n = perpendicular(d);
      assert.ok(nclose(Math.hypot(n.x, n.y, n.z), 1, 1e-15));
      assert.ok(nclose((n.x * d.x + n.y * d.y + n.z * d.z) / Math.hypot(d.x, d.y, d.z), 0, 1e-15));
    }
  });
});
