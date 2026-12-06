import type { IAutoMovieHumanSegmentFrame } from "@automovie/interface";

import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { humanSegmentFrameToLocal } from "./humanSegmentFrameToLocal";

const FRAME: IAutoMovieHumanSegmentFrame = {
  origin: [10, 20, 30],
  axes: [[0, 1, 0], [-1, 0, 0], [0, 0, 1]],
};

describe("humanSegmentFrameToLocal", () => {
  test("removes the origin, then reads the point on each axis", () => {
    // p - o = (-3, 2, 5); its components on X, Y and Z are 2, 3 and 5.
    assert.deepEqual(humanSegmentFrameToLocal(FRAME, [7, 22, 35]), [2, 3, 5]);
  });

  test("puts the origin at zero", () => {
    assert.deepEqual(humanSegmentFrameToLocal(FRAME, [10, 20, 30]), [0, 0, 0]);
  });
});
