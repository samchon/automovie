import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { solidTrimSelfCrossing } from "./solidTrimSelfCrossing";

describe("solidTrimSelfCrossing", () => {
  test("returns -1 for simple polygons", () => {
    assert.equal(solidTrimSelfCrossing([[0, 0], [1, 0], [1, 1], [0, 1]]), -1);
    assert.equal(solidTrimSelfCrossing([[0, 0], [2, 0], [1, 1], [2, 2], [0, 2]]), -1);
  });

  test("returns the first edge that crosses a later non-adjacent edge", () => {
    // A bow tie: edge 0 from (0,0) to (1,1) crosses edge 2 from (1,0) to (0,1).
    assert.equal(solidTrimSelfCrossing([[0, 0], [1, 1], [1, 0], [0, 1]]), 0);
    // Rotated by one, the crossing pair is edges 1 and 3.
    assert.equal(solidTrimSelfCrossing([[1, 1], [1, 0], [0, 1], [0, 0]]), 1);
  });

  test("ignores edges that only touch", () => {
    // The last vertex lies on edge 0: orient2d vanishes, so no strict crossing.
    assert.equal(solidTrimSelfCrossing([[0, 0], [2, 0], [2, 1], [1, 0]]), -1);
  });
});
