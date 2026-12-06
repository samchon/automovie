import type { IAutoMovieHumanSegmentFrame } from "@automovie/interface";

import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { humanSegmentFrameInverse } from "./humanSegmentFrameInverse";

describe("humanSegmentFrameInverse", () => {
  test("writes the figure's frame in the segment's: axes A^T and origin -A^T o", () => {
    const frame: IAutoMovieHumanSegmentFrame = {
      origin: [10, 20, 30],
      axes: [[0, 1, 0], [-1, 0, 0], [0, 0, 1]],
    };
    // A^T o = (x . o, y . o, z . o) = (20, -10, 30).
    assert.deepEqual(humanSegmentFrameInverse(frame), {
      origin: [-20, 10, -30],
      axes: [[0, -1, 0], [1, 0, 0], [0, 0, 1]],
    });
  });

  test("returns the frame itself when applied twice", () => {
    const frame: IAutoMovieHumanSegmentFrame = {
      origin: [1, 2, 3],
      axes: [[0, 0, 1], [1, 0, 0], [0, 1, 0]],
    };
    assert.deepEqual(humanSegmentFrameInverse(humanSegmentFrameInverse(frame)), frame);
  });
});
