import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import type { IProjectedClearanceTriangle } from "./IProjectedClearanceTriangle";
import { depth } from "./depth";

describe("depth", () => {
  test("interpolates the corner depths with the barycentric weights", () => {
    const triangle: IProjectedClearanceTriangle = {
      points: [
        [0, 0, 1],
        [2, 0, 2],
        [0, 2, 3],
      ],
      vertices: [0, 1, 2],
      ordinal: 0,
      area: 4,
      bounds: [0, 0, 2, 2],
    };
    assert.equal(depth(triangle, [0.5, 0.25, 0.25]), 1.75);
    assert.equal(depth(triangle, [0, 0, 1]), 3);
    // Weights outside the triangle extrapolate the plane.
    assert.equal(depth(triangle, [-1, 1, 1]), 4);
  });
});
