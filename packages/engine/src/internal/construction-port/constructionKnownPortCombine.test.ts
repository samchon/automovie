import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";

import { constructionKnownPortCombine } from "./constructionKnownPortCombine";

describe("constructionKnownPortCombine", () => {
  test("blends two points convexly", () => {
    assert.deepEqual(constructionKnownPortCombine([0, 4, 8], [4, 8, 0], 0), [0, 4, 8]);
    assert.deepEqual(constructionKnownPortCombine([0, 4, 8], [4, 8, 0], 1), [4, 8, 0]);
    assert.deepEqual(constructionKnownPortCombine([0, 4, 8], [4, 8, 0], 0.25), [1, 5, 6]);
  });
});
