import type { IAutoMovieHumanSegmentFrame } from "@automovie/interface";

import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { humanSegmentFrameCompose } from "./humanSegmentFrameCompose";

const PARENT: IAutoMovieHumanSegmentFrame = {
  origin: [10, 20, 30],
  axes: [[0, 1, 0], [-1, 0, 0], [0, 0, 1]],
};

describe("humanSegmentFrameCompose", () => {
  test("places a child written in its parent's frame into the figure's frame", () => {
    const child: IAutoMovieHumanSegmentFrame = {
      origin: [2, 3, 5],
      axes: [[1, 0, 0], [0, 0, 1], [0, -1, 0]],
    };
    // Origin o + A q = (10 - 3, 20 + 2, 30 + 5); each child axis turned by A.
    assert.deepEqual(humanSegmentFrameCompose(PARENT, child), {
      origin: [7, 22, 35],
      axes: [[0, 1, 0], [0, 0, 1], [1, 0, 0]],
    });
  });

  test("returns the child unchanged under the identity parent", () => {
    const identity: IAutoMovieHumanSegmentFrame = { origin: [0, 0, 0], axes: [[1, 0, 0], [0, 1, 0], [0, 0, 1]] };
    const child: IAutoMovieHumanSegmentFrame = { origin: [2, 3, 5], axes: [[0.6, 0.8, 0], [-0.8, 0.6, 0], [0, 0, 1]] };
    assert.deepEqual(humanSegmentFrameCompose(identity, child), child);
  });
});
