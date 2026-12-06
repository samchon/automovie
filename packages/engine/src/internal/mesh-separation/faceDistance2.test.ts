import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { faceDistance2 } from "./faceDistance2";

/** The right triangle with legs of 2 m in z = 0. */
const FLOOR: Float64Array = new Float64Array([0, 0, 0, 2, 0, 0, 0, 2, 0]);

describe("faceDistance2", () => {
  test("squares the height of a point that projects inside the face", () => {
    // The point at offset 3 stands 3 m above the face's interior.
    assert.equal(faceDistance2(new Float64Array([9, 9, 9, 0.5, 0.5, 3]), 3, FLOOR), 9);
    // On an edge the face still holds the projection.
    assert.equal(faceDistance2(new Float64Array([1, 0, -2]), 0, FLOOR), 4);
  });

  test("leaves a point outside the face and a triangle without area to the edges", () => {
    assert.equal(faceDistance2(new Float64Array([3, 3, 1]), 0, FLOOR), Infinity);
    const collinear: Float64Array = new Float64Array([0, 0, 0, 1, 0, 0, 2, 0, 0]);
    assert.equal(faceDistance2(new Float64Array([1, 0, 1]), 0, collinear), Infinity);
  });
});
