import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieHumanSegmentFrame } from "@automovie/interface";

import { humanSegmentFrameToLocalDirection } from "./humanSegmentFrameToLocalDirection";

const FRAME: IAutoMovieHumanSegmentFrame = {
  origin: [10, 20, 30],
  axes: [[0, 1, 0], [-1, 0, 0], [0, 0, 1]],
};

describe("humanSegmentFrameToLocalDirection", () => {
  test("reads the direction on each axis and ignores the origin", () => {
    assert.deepEqual(humanSegmentFrameToLocalDirection(FRAME, [-3, 2, 5]), [2, 3, 5]);
  });
});
