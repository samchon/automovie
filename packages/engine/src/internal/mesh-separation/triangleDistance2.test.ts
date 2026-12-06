import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { triangleDistance2 } from "./triangleDistance2";

describe("triangleDistance2", () => {
  test("takes a corner over a face when it is nearest", () => {
    const floor: Float64Array = new Float64Array([0, 0, 0, 2, 0, 0, 0, 2, 0]);
    // A sliver whose lowest corner stands 2 m above the floor's interior.
    const sliver: Float64Array = new Float64Array([0.5, 0.5, 2, 0.6, 0.5, 3, 0.5, 0.6, 3]);
    assert.equal(triangleDistance2(floor, sliver), 4);
    assert.equal(triangleDistance2(sliver, floor), 4);
  });

  test("takes the nearest edge pair of perpendicular triangles", () => {
    const a: Float64Array = new Float64Array([0, 0, 0, 2, 0, 0, 1, -1, 0]);
    // Its edge along y = 0 runs 1 m below b's edge from (1, 0, 1) to (1, 2, 1).
    const b: Float64Array = new Float64Array([1, 0, 1, 1, 2, 1, 1, 1, 2]);
    assert.equal(triangleDistance2(a, b), 1);
  });

  test("measures a collinear triangle through its edges", () => {
    const line: Float64Array = new Float64Array([0, 0, 3, 1, 0, 3, 2, 0, 3]);
    const floor: Float64Array = new Float64Array([0, 0, 0, 2, 0, 0, 0, 2, 0]);
    assert.equal(triangleDistance2(line, floor), 9);
  });
});
