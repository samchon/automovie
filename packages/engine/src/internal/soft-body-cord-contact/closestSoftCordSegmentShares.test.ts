import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { closestSoftCordSegmentShares } from "./closestSoftCordSegmentShares";

function shares(points: number[], a: number, b: number): [number, number] {
  return closestSoftCordSegmentShares(Float64Array.from(points), a, b);
}

test("finds the crossing of two skew segments at their midpoints", () => {
  // Segment 0 runs along x through (1, 0, 0); segment 2 runs along z above it.
  assert.deepEqual(
    shares([0, 0, 0, 2, 0, 0, 1, 1, -1, 1, 1, 1], 0, 2),
    [0.5, 0.5],
  );
});

test("clamps a closest point beyond a segment's end", () => {
  assert.deepEqual(shares([0, 0, 0, 1, 0, 0, 3, 1, 0, 3, 2, 0], 0, 2), [1, 0]);
});

test("takes the first end of the first segment for parallel segments", () => {
  assert.deepEqual(shares([0, 0, 0, 1, 0, 0, 0, 1, 0, 1, 1, 0], 0, 2), [0, 0]);
});

test("reads degenerate segments as points", () => {
  assert.deepEqual(shares([2, 0, 0, 2, 0, 0, 0, 0, 0, 0, 0, 0], 0, 2), [0, 0]);
  // A point against a segment: the share of its projection onto the other.
  assert.deepEqual(
    shares([1, 5, 0, 1, 5, 0, 0, 0, 0, 4, 0, 0], 0, 2),
    [0, 0.25],
  );
  assert.deepEqual(
    shares([0, 0, 0, 4, 0, 0, 3, 5, 0, 3, 5, 0], 0, 2),
    [0.75, 0],
  );
});
