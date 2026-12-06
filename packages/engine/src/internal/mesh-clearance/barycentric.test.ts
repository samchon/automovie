import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import type { IProjectedClearanceTriangle } from "./IProjectedClearanceTriangle";
import { barycentric } from "./barycentric";

const triangle = (points: number[][], area: number): IProjectedClearanceTriangle => ({ points, vertices: [0, 1, 2], ordinal: 0, area, bounds: [0, 0, 2, 2] });

describe("barycentric", () => {
  test("returns the weights of a point in either winding", () => {
    const ccw: IProjectedClearanceTriangle = triangle(
      [
        [0, 0, 0],
        [2, 0, 0],
        [0, 2, 0],
      ],
      4,
    );
    assert.deepEqual(barycentric(ccw, [0.5, 0.5]), [0.5, 0.25, 0.25]);
    assert.deepEqual(barycentric(ccw, [2, 0]), [0, 1, 0]);
    assert.deepEqual(barycentric(ccw, [2, 2]), [-1, 1, 1]);
    const cw: IProjectedClearanceTriangle = triangle(
      [
        [0, 0, 0],
        [0, 2, 0],
        [2, 0, 0],
      ],
      -4,
    );
    assert.deepEqual(barycentric(cw, [0.5, 0.5]), [0.5, 0.25, 0.25]);
  });
});
