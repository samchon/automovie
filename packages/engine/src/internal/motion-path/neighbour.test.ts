import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { neighbour } from "./neighbour";

const points = [{ x: 0, y: 0, z: 0 }, { x: 1, y: 0, z: 0 }, { x: 1, y: 2, z: 0 }];

describe("neighbour", () => {
  test("wraps around a closed path", () => {
    assert.equal(neighbour(points, true, -1), points[2]);
    assert.equal(neighbour(points, true, 3), points[0]);
    assert.equal(neighbour(points, true, 4), points[1]);
  });

  test("mirrors past an open path's ends, as three.js continues its curve", () => {
    assert.deepEqual(neighbour(points, false, -1), { x: -1, y: 0, z: 0 });
    assert.deepEqual(neighbour(points, false, 3), { x: 1, y: 4, z: 0 });
  });

  test("returns an inner point itself", () => {
    assert.equal(neighbour(points, false, 1), points[1]);
  });
});
