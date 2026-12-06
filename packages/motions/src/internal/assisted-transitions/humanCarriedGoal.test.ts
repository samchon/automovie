import type { IAutoMovieMotionHumanSegment } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { humanCarriedGoal } from "./humanCarriedGoal";

describe("humanCarriedGoal", () => {
  test("plants the carrying hand at the carry, on its frame bone, with its reference", () => {
    const carry: IAutoMovieMotionHumanSegment.ICarry = {
      frame: "chest",
      position: { x: 0.1, y: -0.2, z: 0.3 },
      rotation: { x: 0, y: 0, z: 0, w: 1 },
      elbow: { x: 0.25, y: -0.3, z: 0.1 },
      reference: { upper: [30, 20, 0], lower: [90, 0, 0] },
      digits: {},
    };
    assert.deepEqual(humanCarriedGoal(carry), {
      point: carry.position,
      rotation: carry.rotation,
      bend: carry.elbow,
      on: "chest",
      reference: carry.reference,
      planted: true,
    });
  });
});
