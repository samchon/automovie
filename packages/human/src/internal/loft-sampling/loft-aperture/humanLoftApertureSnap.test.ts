import type { AutoMovieVector3Tuple, IAutoMovieHumanLoftApertureConstruction } from "@automovie/interface";

import { assert, describe, test } from "../../../../../../test/src/support/unit";
import { humanLoftApertureOutline } from "./humanLoftApertureOutline";
import { humanLoftApertureSnap } from "./humanLoftApertureSnap";

describe("humanLoftApertureSnap", () => {
  const outline: IAutoMovieHumanLoftApertureConstruction.IOutline = humanLoftApertureOutline(
    { name: "square", order: 0, coefficients: [0, 0, 0], forward: [0, 0, 1], depth: 1 },
    [
      [-2, -2, 0],
      [2, -2, 0],
      [2, 2, 0],
      [-2, 2, 0],
    ],
  );

  test("moves a point within its plane to the nearest point of the outline, keeping its depth", () => {
    const near = (p: AutoMovieVector3Tuple, q: AutoMovieVector3Tuple): boolean =>
      p.every((x: number, k: number): boolean => Math.abs(x - q[k]!) < 1e-15);
    assert.ok(near(humanLoftApertureSnap(outline, [0.5, 1.5, 7]), [0.5, 2, 7]));
    assert.ok(near(humanLoftApertureSnap(outline, [3, -1, -4]), [2, -1, -4]));
    // Beyond a corner the nearest point is the corner.
    assert.ok(near(humanLoftApertureSnap(outline, [5, 6, 0]), [2, 2, 0]));
  });

  test("leaves a point already on the outline", () => {
    assert.deepEqual(humanLoftApertureSnap(outline, [2, 0.25, 1]), [2, 0.25, 1]);
  });
});
