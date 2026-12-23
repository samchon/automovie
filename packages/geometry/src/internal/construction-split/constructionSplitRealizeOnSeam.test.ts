import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { constructionSplitRealizeOnSeam } from "./constructionSplitRealizeOnSeam";
import type {
  IAutoMovieConstructionSplitSeam,
} from "../../geometry/construction/IAutoMovieConstructionSplitSeam";

describe("constructionSplitRealizeOnSeam", () => {
  // A seam 10 mm long whose unit-speed tangent is +x and whose bend is +y.
  const seam: IAutoMovieConstructionSplitSeam.ISeam = {
    ends: [
      [0, 0, 0],
      [10, 0, 0],
    ],
    normal: [0, 0, 1],
    length: 10,
    at: (t: number): IAutoMovieConstructionSplitSeam.IPoint => ({
      point: [10 * t, 0, 0],
      tangent: [1, 0, 0],
      bend: [0, 1, 0],
    }),
  };

  test("reads the share's point with derivatives at the clock's speed", () => {
    // Half a share per radian over 10 mm is 5 mm per radian.
    assert.deepEqual(constructionSplitRealizeOnSeam(seam, 0.25, 0.5), {
      p: [2.5, 0, 0],
      d1: [5, 0, 0],
      d2: [0, 25, 0],
    });
  });

  test("reverses the first derivative and keeps the second under a negative rate", () => {
    assert.deepEqual(constructionSplitRealizeOnSeam(seam, 0.5, -0.5), {
      p: [5, 0, 0],
      d1: [-5, -0, -0],
      d2: [0, 25, 0],
    });
  });
});
