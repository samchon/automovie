import type { IAutoMovieHumanSegmentFrame } from "@automovie/interface";

import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { humanSegmentFrameToWorldDirection } from "./humanSegmentFrameToWorldDirection";

describe("humanSegmentFrameToWorldDirection", () => {
  test("weights each axis by its local component and ignores the origin", () => {
    const frame: IAutoMovieHumanSegmentFrame = {
      origin: [10, 20, 30],
      axes: [[1, 2, 3], [4, 5, 6], [7, 8, 9]],
    };
    // 1 x + 1 y - 1 z.
    assert.deepEqual(humanSegmentFrameToWorldDirection(frame, [1, 1, -1]), [-2, -1, 0]);
  });
});
