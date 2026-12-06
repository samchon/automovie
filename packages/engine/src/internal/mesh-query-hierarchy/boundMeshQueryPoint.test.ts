import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { boundMeshQueryPoint } from "./boundMeshQueryPoint";

const BOX = { low: [0, 0, 0], high: [1, 2, 3] };

describe("boundMeshQueryPoint", () => {
  test("returns the squared distance from a point to a closed box, zero inside", () => {
    assert.equal(boundMeshQueryPoint(BOX, [0.5, 1, 1.5]), 0);
    assert.equal(boundMeshQueryPoint(BOX, [1, 2, 3]), 0);
    // (3, 4, 0) away from the corner (1, 2, 3) -> 9 + 4 + 0... measured per axis.
    assert.equal(boundMeshQueryPoint(BOX, [4, 6, 3]), 9 + 16);
    assert.equal(boundMeshQueryPoint(BOX, [-1, -1, -1]), 1 + 1 + 1);
  });

  test("stops at the first partial sum beyond the cutoff", () => {
    // x alone gives 9, which exceeds the cutoff, so y and z are not added.
    assert.equal(boundMeshQueryPoint(BOX, [4, 6, 10], 8), 9);
    assert.equal(boundMeshQueryPoint(BOX, [2, 6, 10], 8), 1 + 16);
    assert.equal(boundMeshQueryPoint(BOX, [2, 3, 10], 100), 1 + 1 + 49);
  });
});
