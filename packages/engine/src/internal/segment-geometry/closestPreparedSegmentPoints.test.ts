import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { closestPreparedSegmentPoints } from "./closestPreparedSegmentPoints";
import { prepareClosestSegment } from "./prepareClosestSegment";

const v = (x: number, y: number, z: number) => ({ x, y, z });

describe("closestPreparedSegmentPoints", () => {
  test("places both witnesses and measures the distance between them", () => {
    const result = closestPreparedSegmentPoints(
      prepareClosestSegment(v(0, 0, 0), v(4, 0, 0)),
      prepareClosestSegment(v(1, 3, -3), v(1, 3, 1)),
    );
    assert.deepEqual(result, { pointA: v(1, 0, 0), pointB: v(1, 3, 0), distance: 3 });
  });

  test("returns copies of the coincident points at zero distance", () => {
    const a = v(2, 2, 2);
    const result = closestPreparedSegmentPoints(prepareClosestSegment(a, a), prepareClosestSegment(v(2, 2, 2), v(2, 2, 2)));
    assert.deepEqual(result, { pointA: a, pointB: a, distance: 0 });
    assert.notEqual(result.pointA, a);
  });
});
