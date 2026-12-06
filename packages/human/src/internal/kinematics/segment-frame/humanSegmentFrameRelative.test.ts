import type { IAutoMovieHumanSegmentFrame } from "@automovie/interface";

import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { humanSegmentFrameRelative } from "./humanSegmentFrameRelative";

const PARENT: IAutoMovieHumanSegmentFrame = {
  origin: [10, 20, 30],
  axes: [[0, 1, 0], [-1, 0, 0], [0, 0, 1]],
};

describe("humanSegmentFrameRelative", () => {
  test("writes the child's origin as A_p^T (o_c - o_p) and its rotation as A_p^T A_c", () => {
    const child: IAutoMovieHumanSegmentFrame = {
      origin: [7, 22, 35],
      axes: [[0, 1, 0], [0, 0, 1], [1, 0, 0]],
    };
    assert.deepEqual(humanSegmentFrameRelative(PARENT, child), {
      offset: [2, 3, 5],
      rotation: [[1, 0, 0], [0, 0, -1], [0, 1, 0]],
    });
  });

  test("reads a child equal to its parent as no offset and no rotation", () => {
    assert.deepEqual(humanSegmentFrameRelative(PARENT, PARENT), {
      offset: [0, 0, 0],
      rotation: [[1, 0, 0], [0, 1, 0], [0, 0, 1]],
    });
  });
});
