import type { AutoMovieQuaternionTuple } from "@automovie/interface";

import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { humanSkeletonMathFromAxisAngle } from "./humanSkeletonMathFromAxisAngle";

const near = (a: AutoMovieQuaternionTuple, b: AutoMovieQuaternionTuple): boolean =>
  a.every((x: number, k: number): boolean => Math.abs(x - b[k]!) <= 1e-15);

describe("humanSkeletonMathFromAxisAngle", () => {
  test("puts the half angle's sine on the axis and its cosine in w", () => {
    const h: number = Math.SQRT1_2;
    assert.ok(near(humanSkeletonMathFromAxisAngle([1, 0, 0], 90), [h, 0, 0, h]));
    assert.ok(near(humanSkeletonMathFromAxisAngle([0, 0, 1], 180), [0, 0, 1, 0]));
  });

  test("reads degrees, so a whole turn is the double cover -1", () => {
    assert.ok(near(humanSkeletonMathFromAxisAngle([0, 1, 0], 360), [0, 0, 0, -1]));
  });
});
