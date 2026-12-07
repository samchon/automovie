import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieMotionHumanPosture } from "@automovie/interface";

import { danceFootworkAbove } from "./danceFootworkAbove";

describe("danceFootworkAbove", () => {
  test("removes hips, legs, feet and toes while preserving trunk, head and arm joints", () => {
    const input: IAutoMovieMotionHumanPosture["joints"] = {
      hips: [5, 0, 0],
      spine: [12, 3, 0],
      chest: [8, 0, -4],
      head: [-5, 10, 0],
      leftUpperArm: [20, 15, 0],
      rightHand: [0, 5, 0],
      leftUpperLeg: [30, 0, 0],
      rightLowerLeg: [45, 0, 0],
      leftFoot: [-10, 0, 0],
      rightToes: [15, 0, 0],
    };
    const above: IAutoMovieMotionHumanPosture["joints"] = danceFootworkAbove(input);

    assert.deepEqual(above, {
      spine: [12, 3, 0],
      chest: [8, 0, -4],
      head: [-5, 10, 0],
      leftUpperArm: [20, 15, 0],
      rightHand: [0, 5, 0],
    });
    assert.deepEqual(input.leftUpperLeg, [30, 0, 0]);
  });
});
