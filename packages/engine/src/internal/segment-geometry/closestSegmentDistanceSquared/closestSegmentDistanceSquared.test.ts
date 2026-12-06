import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { closestSegmentDistanceSquared } from "./closestSegmentDistanceSquared";

const v = (x: number, y: number, z: number) => ({ x, y, z });

describe("closestSegmentDistanceSquared", () => {
  test("squares the gap between skew and separated segments", () => {
    assert.equal(closestSegmentDistanceSquared(v(0, 0, 0), v(4, 0, 0), v(1, 3, -3), v(1, 3, 1)), 9);
    assert.equal(closestSegmentDistanceSquared(v(0, 0, 0), v(1, 0, 0), v(4, 4, 0), v(4, 9, 0)), 25);
  });

  test("is zero for crossing segments and coincident points", () => {
    assert.equal(closestSegmentDistanceSquared(v(-1, 0, 0), v(1, 0, 0), v(0, -1, 0), v(0, 1, 0)), 0);
    assert.equal(closestSegmentDistanceSquared(v(2, 2, 2), v(2, 2, 2), v(2, 2, 2), v(2, 2, 2)), 0);
  });
});
