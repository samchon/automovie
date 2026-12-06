import type { IAutoMovieMotionStride } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "node:test";

import type { ILeggedRange } from "./ILeggedRange";
import { leggedRange } from "./leggedRange";

const standing: ILeggedRange = {
  joint: { x: 0, y: 12, z: 2 },
  tip: { x: 3, y: 0, z: 1 },
  sole: { x: 4, y: -1, z: 3 },
  reach: 13,
};

describe("leggedRange", () => {
  test("keeps the sole offset and bounds travel along the stance line", () => {
    // The 5-12-13 triangle gives a ground radius of 5. A lateral offset of 3
    // leaves a fore-and-aft half-chord of 4 by the 3-4-5 triangle.
    const expected: IAutoMovieMotionStride.IRange = {
      nominal: { x: 1, y: -1, z: 4 },
      deviation: { x: 5, y: 0, z: 4 },
    };
    assert.deepEqual(leggedRange(standing), expected);
  });

  test("refuses a stance whose travel line only touches the reach disc", () => {
    assert.equal(
      leggedRange({ ...standing, tip: { ...standing.tip, x: 5 } }),
      undefined,
    );
  });
});
