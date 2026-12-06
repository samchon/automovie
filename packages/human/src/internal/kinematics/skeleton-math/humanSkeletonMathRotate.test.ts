import type { AutoMovieVector3Tuple } from "@automovie/interface";

import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { humanSkeletonMathRotate } from "./humanSkeletonMathRotate";

const near = (a: AutoMovieVector3Tuple, b: AutoMovieVector3Tuple): boolean =>
  a.every((x: number, k: number): boolean => Math.abs(x - b[k]!) <= 1e-15);

describe("humanSkeletonMathRotate", () => {
  test("turns X to Y by a quarter turn about Z", () => {
    const h: number = Math.SQRT1_2;
    assert.ok(near(humanSkeletonMathRotate([0, 0, h, h], [1, 0, 0]), [0, 1, 0]));
  });

  test("returns the vector under the identity", () => {
    assert.ok(near(humanSkeletonMathRotate([0, 0, 0, 1], [3, -4, 12]), [3, -4, 12]));
  });

  test("keeps the vector's length under a general unit quaternion", () => {
    const q: [number, number, number, number] = [0.5, -0.5, 0.5, 0.5];
    const v: AutoMovieVector3Tuple = humanSkeletonMathRotate(q, [3, -4, 12]);
    assert.ok(Math.abs(Math.hypot(...v) - 13) <= 1e-14);
  });
});
