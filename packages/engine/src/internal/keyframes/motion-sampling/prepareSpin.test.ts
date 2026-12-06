import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { prepareSpin } from "./prepareSpin";

const HALF: number = Math.SQRT1_2;

describe("prepareSpin", () => {
  test("reads the rotation vector of a rotation composed onto a fixed orientation", () => {
    // A quarter turn back about +Y undoes the quarter turn it is composed onto.
    const spin = prepareSpin({ x: 0, y: HALF, z: 0, w: HALF });
    const undone = spin({ x: 0, y: -HALF, z: 0, w: HALF });
    assert.ok(Math.hypot(undone.x, undone.y, undone.z) <= 1e-12);
    // Composed again, it makes a half turn about +Y.
    const half = spin({ x: 0, y: HALF, z: 0, w: HALF });
    assert.ok(Math.abs(Math.abs(half.y) - Math.PI) <= 1e-12);
    assert.ok(Math.abs(half.x) <= 1e-12 && Math.abs(half.z) <= 1e-12);
  });
});
