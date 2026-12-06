import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { segmentDistance2 } from "./segmentDistance2";

/** Squared distance between segments a-b and c-d, each given as two XYZ triples. */
function between(a: number[], b: number[], c: number[], d: number[]): number {
  return segmentDistance2(new Float64Array([...a, ...b]), 0, 3, new Float64Array([...c, ...d]), 0, 3);
}

describe("segmentDistance2", () => {
  test("measures parallel, skew and clamped segment pairs", () => {
    // Parallel unit segments 1 m apart in y and z.
    assert.equal(between([0, 0, 0], [1, 0, 0], [0, 1, 1], [1, 1, 1]), 2);
    // Skew segments meet at (1, 0, 0) and (1, 0, 1).
    assert.equal(between([0, 0, 0], [2, 0, 0], [1, -1, 1], [1, 1, 1]), 1);
    // Both closest points clamp to ends: (1, 0, 0) and (3, 1, 0).
    assert.equal(between([0, 0, 0], [1, 0, 0], [3, 1, 0], [4, 1, 0]), 5);
  });

  test("reads a zero-length segment as its point", () => {
    assert.equal(between([0, 0, 0], [0, 0, 0], [3, 4, 0], [3, 4, 0]), 25);
    assert.equal(between([1, 2, 0], [1, 2, 0], [0, 0, 0], [2, 0, 0]), 4);
    assert.equal(between([0, 0, 0], [2, 0, 0], [1, 0, 3], [1, 0, 3]), 9);
  });

  test("reads segments at their offsets within shared buffers", () => {
    const p: Float64Array = new Float64Array([9, 9, 9, 0, 0, 0, 2, 0, 0]);
    const q: Float64Array = new Float64Array([1, 0, 3, 7, 7, 7, 1, 0, 5]);
    assert.equal(segmentDistance2(p, 3, 6, q, 0, 6), 9);
  });
});
