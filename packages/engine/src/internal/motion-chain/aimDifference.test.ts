import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { nclose } from "../../../../../tooling/test-runner/src/support/numeric/nclose";
import { aimDifference } from "./aimDifference";

const ray = { origin: { x: 1, y: 2, z: 3 }, direction: { x: 1, y: 0, z: 0 } };

describe("aimDifference", () => {
  test("reads the angle and the cross product toward a target off the axis", () => {
    // The target lies 45 degrees off +x in the xy plane.
    const read = aimDifference(ray, { x: 3, y: 4, z: 3 });
    assert.ok(nclose(read.degrees, 45, 1e-12));
    assert.ok(nclose(read.sine, Math.SQRT1_2, 1e-15));
    assert.deepEqual([read.cross.x, read.cross.y], [0, 0]);
    assert.ok(nclose(read.cross.z, Math.SQRT1_2, 1e-15));
  });

  test("reads zero for a target ahead and a half turn for one behind", () => {
    assert.equal(aimDifference(ray, { x: 9, y: 2, z: 3 }).degrees, 0);
    assert.equal(aimDifference(ray, { x: -9, y: 2, z: 3 }).degrees, 180);
  });

  test("refuses a target at the ray's origin", () => {
    assert.throws(() => aimDifference(ray, { x: 1, y: 2, z: 3 }), RangeError);
  });
});
