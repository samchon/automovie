import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";

import { constructionKnownPortDifference } from "./constructionKnownPortDifference";

describe("constructionKnownPortDifference", () => {
  test("scales the difference from the first to the second point", () => {
    assert.deepEqual(constructionKnownPortDifference([1, 2, 3], [4, 0, 3], 2), [6, -4, 0]);
    assert.deepEqual(constructionKnownPortDifference([1, 2, 3], [4, 0, 3], -1), [-3, 2, -0]);
  });
});
