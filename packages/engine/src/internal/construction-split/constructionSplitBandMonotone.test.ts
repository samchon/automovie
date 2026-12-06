import type { AutoMovieVector3Tuple, IAutoMovieBlendColumn } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";

import { constructionSplitBandMonotone } from "./constructionSplitBandMonotone";

describe("constructionSplitBandMonotone", () => {
  // A unit chord along x with chosen end ribbons.
  const column = (first: AutoMovieVector3Tuple, second: AutoMovieVector3Tuple): IAutoMovieBlendColumn => ({
    start: { point: [0, 0, 0], first, second },
    end: { point: [1, 0, 0], first: [1, 0, 0], second: [0, 0, 0] },
  });

  test("admits ribbons whose Bézier controls advance along the chord", () => {
    // Controls 0, 1/5, 2/5, 3/5, 4/5 and 1.
    assert.equal(constructionSplitBandMonotone(column([1, 0, 0], [0, 0, 0]), 1), true);
  });

  test("refuses a first ribbon that turns back", () => {
    assert.equal(constructionSplitBandMonotone(column([-10, 0, 0], [0, 0, 0]), 1), false);
  });

  test("refuses a second ribbon that turns back at full scale and admits it scaled away", () => {
    // At f = 1 the third control stands at 2/5 - 100/20 < 1/5.
    assert.equal(constructionSplitBandMonotone(column([1, 0, 0], [-100, 0, 0]), 1), false);
    assert.equal(constructionSplitBandMonotone(column([1, 0, 0], [-100, 0, 0]), 0), true);
  });

  test("ignores motion across the chord", () => {
    assert.equal(constructionSplitBandMonotone(column([0, 50, 0], [0, 0, -80]), 1), true);
  });
});
