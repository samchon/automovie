import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieHumanSegmentFrame } from "@automovie/interface";

import { humanSegmentFrameToWorld } from "./humanSegmentFrameToWorld";

const FRAME: IAutoMovieHumanSegmentFrame = {
  origin: [10, 20, 30],
  axes: [[0, 1, 0], [-1, 0, 0], [0, 0, 1]],
};

describe("humanSegmentFrameToWorld", () => {
  test("turns the local point by the axes, then adds the origin", () => {
    // A q = (-3, 2, 5); o + A q = (7, 22, 35).
    assert.deepEqual(humanSegmentFrameToWorld(FRAME, [2, 3, 5]), [7, 22, 35]);
  });

  test("puts the local zero at the origin", () => {
    assert.deepEqual(humanSegmentFrameToWorld(FRAME, [0, 0, 0]), [10, 20, 30]);
  });
});
