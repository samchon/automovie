import type { AutoMovieVector3Tuple } from "@automovie/interface";

import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { humanSegmentScalingSpread } from "./humanSegmentScalingSpread";

describe("humanSegmentScalingSpread", () => {
  test("scales two oblique components and keeps the third", () => {
    const a: AutoMovieVector3Tuple = [3 / 5, 4 / 5, 0];
    const b: AutoMovieVector3Tuple = [-4 / 5, 3 / 5, 0];
    const scale = humanSegmentScalingSpread(a, b, 2, 0.5);

    // The input is 5a + 10b + (0, 0, 3), so the output is 10a + 5b + (0, 0, 3).
    const actual: AutoMovieVector3Tuple = scale([-5, 10, 3]);
    const expected: AutoMovieVector3Tuple = [2, 11, 3];
    actual.forEach((value: number, axis: number): void => assert.ok(Math.abs(value - (expected[axis] ?? NaN)) <= 1e-12));
  });

  test("returns the vector itself for ratios of one", () => {
    const unchanged: AutoMovieVector3Tuple = [2, 4, 8];
    assert.strictEqual(humanSegmentScalingSpread([1, 0, 0], [0, 1, 0], 1, 1)(unchanged), unchanged);
  });

  test("refuses nonpositive ratios and axes that are not unit and square", () => {
    assert.throws(() => humanSegmentScalingSpread([1, 0, 0], [0, 1, 0], 0, 1), /ratios must be positive/);
    assert.throws(() => humanSegmentScalingSpread([1, 0, 0], [0, 1, 0], 1, -1), /ratios must be positive/);
    assert.throws(() => humanSegmentScalingSpread([2, 0, 0], [0, 1, 0], 1, 1), /axes must be unit and square/);
    assert.throws(() => humanSegmentScalingSpread([1, 0, 0], [-1, 0, 0], 1, 1), /axes must be unit and square/);
  });
});
