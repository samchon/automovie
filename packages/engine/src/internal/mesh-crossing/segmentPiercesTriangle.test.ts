import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { segmentPiercesTriangle } from "./segmentPiercesTriangle";

// The unit right triangle on the z = 0 plane.
const FLOOR: number[][] = [
  [0, 0, 0],
  [1, 0, 0],
  [0, 1, 0],
];

describe("segmentPiercesTriangle", () => {
  test("passes a segment through the interior and hands the witness to the classifier", () => {
    const seen: number[][] = [];
    assert.equal(
      segmentPiercesTriangle([0.25, 0.25, -1], [0.25, 0.25, 1], FLOOR, 0, (point) => {
        seen.push([...point]);
        return true;
      }),
      true,
    );
    assert.deepEqual(seen, [[0.25, 0.25, 0]]);
    assert.equal(
      segmentPiercesTriangle([0.25, 0.25, -1], [0.25, 0.25, 1], FLOOR, 0, () => false),
      false,
    );
  });

  test("refuses a segment ending on the surface, missing it or lying parallel", () => {
    assert.equal(segmentPiercesTriangle([0.25, 0.25, -1], [0.25, 0.25, 0], FLOOR, 0), false);
    assert.equal(segmentPiercesTriangle([2, 2, -1], [2, 2, 1], FLOOR, 0), false);
    assert.equal(segmentPiercesTriangle([0, 0, 1], [1, 1, 1], FLOOR, 0), false);
  });

  test("narrows every bound inward by the tolerance", () => {
    // u = 0.05 lies inside, but within a 0.1 margin of the edge.
    assert.equal(segmentPiercesTriangle([0.05, 0.3, -1], [0.05, 0.3, 1], FLOOR, 0), true);
    assert.equal(segmentPiercesTriangle([0.05, 0.3, -1], [0.05, 0.3, 1], FLOOR, 0.1), false);
  });
});
