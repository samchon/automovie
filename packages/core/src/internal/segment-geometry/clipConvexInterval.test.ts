import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { clipConvexInterval } from "./clipConvexInterval";

type Point = readonly [number, number];

// The triangle x >= 0, y >= 0, x + y <= 2.
const SIDES: readonly ((point: Point) => number)[] = [
  ([x]) => x,
  ([, y]) => y,
  ([x, y]) => 2 - x - y,
];

describe("clipConvexInterval", () => {
  test("returns the entry and exit shares of a segment through the region", () => {
    // y = 1 is inside for x from 0 to 1, a quarter to a half of x from -1 to 3.
    assert.deepEqual(clipConvexInterval(SIDES, [-1, 1], [3, 1]), [0.25, 0.5]);
    assert.deepEqual(clipConvexInterval(SIDES, [3, 1], [-1, 1]), [0.5, 0.75]);
  });

  test("keeps a segment inside whole and one that only touches a corner at one share", () => {
    assert.deepEqual(clipConvexInterval(SIDES, [0.5, 0.5], [1, 0.5]), [0, 1]);
    assert.deepEqual(clipConvexInterval(SIDES, [-1, 1], [1, -1]), [0.5, 0.5]);
  });

  test("drops a segment outside one side or passing a corner", () => {
    assert.equal(clipConvexInterval(SIDES, [-1, 0], [-1, 1]), undefined);
    assert.equal(clipConvexInterval(SIDES, [-2, 1], [1, -2]), undefined);
  });
});
