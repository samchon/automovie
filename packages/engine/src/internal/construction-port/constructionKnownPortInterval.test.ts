import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";

import { constructionKnownPortInterval } from "./constructionKnownPortInterval";

describe("constructionKnownPortInterval", () => {
  test("admits only an increasing interval", () => {
    assert.equal(constructionKnownPortInterval([0, 1]), true);
    assert.equal(constructionKnownPortInterval([1, 1]), false);
    assert.equal(constructionKnownPortInterval([2, 1]), false);
  });
});
