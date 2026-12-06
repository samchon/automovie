import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { prepareTurnAngle } from "./prepareTurnAngle";
import { turnRotation } from "./turnRotation";

describe("turnRotation", () => {
  test("turns about the unit line from the first target toward the second", () => {
    const q = turnRotation({ x: 1, y: 1, z: 1 }, { x: 1, y: 3, z: 1 }, prepareTurnAngle(90));
    assert.ok(Math.abs(q.y - Math.SQRT1_2) < 1e-15 && Math.abs(q.w - Math.SQRT1_2) < 1e-15);
    assert.equal(q.x, 0);
    assert.equal(q.z, 0);
  });

  test("reverses the axis when the targets swap", () => {
    const q = turnRotation({ x: 0, y: 0, z: 3 }, { x: 0, y: 0, z: 0 }, prepareTurnAngle(60));
    assert.ok(Math.abs(q.z + 0.5) < 1e-15);
  });

  test("refuses coincident targets", () => {
    assert.throws(() => turnRotation({ x: 1, y: 2, z: 3 }, { x: 1, y: 2, z: 3 }, prepareTurnAngle(30)), RangeError);
  });
});
