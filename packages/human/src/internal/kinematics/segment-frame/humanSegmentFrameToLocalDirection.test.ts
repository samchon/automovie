import type { IAutoMovieHumanSegmentFrame } from "@automovie/interface";

import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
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
