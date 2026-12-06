import type { IAutoMovieMotionHumanSupport } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { limbOf } from "./limbOf";

describe("limbOf", () => {
  test("gives a foot and the knee above it one limb, and every other part its own", () => {
    const cases: [IAutoMovieMotionHumanSupport.Part, number][] = [
      ["leftFoot", 0],
      ["leftKnee", 0],
      ["rightFoot", 1],
      ["rightKnee", 1],
      ["leftHand", 2],
      ["rightHand", 3],
      ["seat", 4],
      ["back", 5],
      ["front", 6],
    ];
    for (const [part, limb] of cases) assert.equal(limbOf(part), limb, part);
  });
});
