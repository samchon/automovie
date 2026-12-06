import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { edgeSide } from "./edgeSide";

describe("edgeSide", () => {
  test("is the signed doubled area of the point and the edge along the normal", () => {
    // Seen from the origin, the edge runs from (-1, -1, 0) to (1, -1, 0): length 2, height 1.
    assert.equal(edgeSide(-1, -1, 0, 1, -1, 0, 0, 0, 1), 2);
    assert.equal(edgeSide(1, -1, 0, -1, -1, 0, 0, 0, 1), -2);
    // A point on the edge's line has no area.
    assert.equal(edgeSide(-1, 0, 0, 1, 0, 0, 0, 0, 1), 0);
  });

  test("scales with the normal and ignores offsets along it", () => {
    assert.equal(edgeSide(-1, -1, 0, 1, -1, 0, 0, 0, 3), 6);
    assert.equal(edgeSide(-1, -1, 5, 1, -1, 5, 0, 0, 1), 2);
  });
});
