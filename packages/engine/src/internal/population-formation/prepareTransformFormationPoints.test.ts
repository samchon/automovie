import type { IAutoMovieFormationMotionState } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { prepareTransformFormationPoint } from "./prepareTransformFormationPoint";
import { prepareTransformFormationPoints } from "./prepareTransformFormationPoints";

describe("prepareTransformFormationPoints", () => {
  test("places every point as the single-point transform does", () => {
    const anchor = { x: 3, y: 0, z: 4 };
    const state: IAutoMovieFormationMotionState = {
      translation: { x: 0.5, y: 0.25, z: -1 },
      facingOffsetDeg: 30,
      spacingScale: { lateral: 1.5, depth: 0.75 },
    };
    const place = prepareTransformFormationPoints(anchor, 45)(state);
    for (const point of [
      { x: 3, y: 0, z: 4 },
      { x: 5, y: 1, z: 2 },
      { x: -1, y: 0, z: 9 },
    ])
      assert.deepEqual(place(point), prepareTransformFormationPoint(point, anchor, 45)(state));
  });
});
