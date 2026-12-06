import type { IAutoMovieHumanSegmentFrame } from "@automovie/interface";

import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { humanSegmentFrameParallel } from "./humanSegmentFrameParallel";

const PARENT: IAutoMovieHumanSegmentFrame = {
  origin: [10, 20, 30],
  axes: [[0, 1, 0], [-1, 0, 0], [0, 0, 1]],
};

describe("humanSegmentFrameParallel", () => {
  test("places the parent's axes at the new origin", () => {
    assert.deepEqual(humanSegmentFrameParallel([2, -1, 4], PARENT), { origin: [2, -1, 4], axes: PARENT.axes });
  });

  test("copies the axes instead of sharing them", () => {
    const placed: IAutoMovieHumanSegmentFrame = humanSegmentFrameParallel([2, -1, 4], PARENT);
    placed.axes[0][1] = -1;
    assert.deepEqual(PARENT.axes[0], [0, 1, 0]);
  });
});
