import type { AutoMovieVector3Tuple } from "@automovie/interface";

import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { humanLimbFrameUnit } from "./humanLimbFrameUnit";

describe("humanLimbFrameUnit", () => {
  test("divides a vector by its Euclidean length", () => {
    const unit: AutoMovieVector3Tuple = humanLimbFrameUnit([3, -4, 12]);
    assert.deepEqual(unit, [3 / 13, -4 / 13, 12 / 13]);
    assert.ok(Math.abs(Math.hypot(...unit) - 1) <= 1e-15);
  });

  test("returns the zero vector unchanged instead of dividing by zero", () => {
    assert.deepEqual(humanLimbFrameUnit([0, 0, 0]), [0, 0, 0]);
  });
});
