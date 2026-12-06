import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { normalizeTrackQuaternion } from "./normalizeTrackQuaternion";

describe("normalizeTrackQuaternion", () => {
  test("scales an x, y, z, w array to unit length in place order", () => {
    assert.deepEqual(normalizeTrackQuaternion([0, 0, 0, 2]), [0, 0, 0, 1]);
    // A 3-4-5 triangle gives 0.6 and 0.8 up to the rounding of 1/5.
    const [x, y, z, w] = normalizeTrackQuaternion([3, 0, 4, 0]);
    assert.ok(Math.abs(x! - 0.6) <= Number.EPSILON && Math.abs(z! - 0.8) <= Number.EPSILON);
    assert.deepEqual([y, w], [0, 0]);
  });
});
