import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { closestPackedSegments } from "./closestPackedSegments";

/** The shares and squared distance of segments a-b and c-d. */
function between(
  a: number[],
  b: number[],
  c: number[],
  d: number[],
): [number, number, number] {
  const shares: Float64Array = new Float64Array(2);
  const distance2: number = closestPackedSegments(
    new Float64Array([...a, ...b]),
    0,
    3,
    new Float64Array([...c, ...d]),
    0,
    3,
    shares,
  );
  return [shares[0]!, shares[1]!, distance2];
}

describe("closestPackedSegments", () => {
  test("finds the crossing of two skew segments", () => {
    // They pass 1 m apart over (1, 0, 0).
    assert.deepEqual(
      between([0, 0, 0], [2, 0, 0], [1, 1, -1], [1, 1, 1]),
      [0.5, 0.5, 1],
    );
  });

  test("clamps both closest points to ends", () => {
    // (1, 0, 0) and (3, 1, 0).
    assert.deepEqual(
      between([0, 0, 0], [1, 0, 0], [3, 1, 0], [4, 1, 0]),
      [1, 0, 5],
    );
    assert.deepEqual(
      between([0, 0, 0], [1, 0, 0], [3, 1, 0], [3, 2, 0]),
      [1, 0, 5],
    );
  });

  test("takes the first end of the first segment for parallel segments", () => {
    assert.deepEqual(
      between([0, 0, 0], [1, 0, 0], [0, 1, 1], [1, 1, 1]),
      [0, 0, 2],
    );
  });

  test("reads a segment of no length as its point", () => {
    assert.deepEqual(
      between([0, 0, 0], [0, 0, 0], [3, 4, 0], [3, 4, 0]),
      [0, 0, 25],
    );
    assert.deepEqual(
      between([1, 5, 0], [1, 5, 0], [0, 0, 0], [4, 0, 0]),
      [0, 0.25, 25],
    );
    assert.deepEqual(
      between([0, 0, 0], [4, 0, 0], [3, 5, 0], [3, 5, 0]),
      [0.75, 0, 25],
    );
  });

  test("reads segments at their offsets within shared buffers", () => {
    const p: Float64Array = new Float64Array([9, 9, 9, 0, 0, 0, 2, 0, 0]);
    const q: Float64Array = new Float64Array([1, 0, 3, 7, 7, 7, 1, 0, 5]);
    assert.equal(
      closestPackedSegments(p, 3, 6, q, 0, 6, new Float64Array(2)),
      9,
    );
  });
});
