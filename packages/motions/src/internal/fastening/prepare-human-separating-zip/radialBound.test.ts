import type { IAutoMoviePhysicalShapeBounds } from "@automovie/interface";

import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { radialBound } from "./radialBound";

function bounds(
  [x0, y0, z0]: readonly [number, number, number],
  [x1, y1, z1]: readonly [number, number, number],
): IAutoMoviePhysicalShapeBounds.IResult {
  return { min: { x: x0, y: y0, z: z0 }, max: { x: x1, y: y1, z: z1 } };
}

function close(actual: number, expected: number): void {
  assert.ok(Math.abs(actual - expected) < 1e-15, `${actual} is not ${expected}`);
}

describe("radialBound", () => {
  test("reaches the far corner of a centred footprint", () => {
    // A 6 by 8 mm footprint: its corners lie 5 mm from the axis.
    close(radialBound(bounds([-0.003, -0.001, -0.004], [0.003, 0.001, 0.004])), 0.005);
  });

  test("takes the farther side of each axis wherever the box sits", () => {
    // Off to +X and -Z, the far corner is 6 mm across and 8 mm deep.
    close(radialBound(bounds([0.002, 0, -0.008], [0.006, 0, -0.001])), 0.01);
    // Off to -X and +Z, the far sides are the minimum and the maximum.
    close(radialBound(bounds([-0.006, 0, 0.001], [-0.002, 0, 0.008])), 0.01);
  });

  test("ignores the extent along the axis", () => {
    close(radialBound(bounds([-0.003, -5, -0.004], [0.003, 5, 0.004])), 0.005);
  });
});
