import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { boundWorldPoints } from "./boundWorldPoints";

describe("boundWorldPoints", () => {
  test("folds every point into the smallest box, sharing no object", () => {
    const points = [
      { x: 1, y: -2, z: 3 },
      { x: -4, y: 5, z: 0 },
      { x: 2, y: 0, z: -6 },
    ];
    const box = boundWorldPoints(points);
    assert.deepEqual(box, { min: { x: -4, y: -2, z: -6 }, max: { x: 2, y: 5, z: 3 } });
    assert.ok(box !== null && box.min !== points[0] && box.max !== points[0]);
  });

  test("answers null for no points and bounds more points than a call can spread", () => {
    assert.equal(boundWorldPoints([]), null);
    const many = Array.from({ length: 200_000 }, (_, i) => ({ x: i, y: 1 - i, z: 0 }));
    assert.deepEqual(boundWorldPoints(many), { min: { x: 0, y: -199_998, z: 0 }, max: { x: 199_999, y: 1, z: 0 } });
  });
});
