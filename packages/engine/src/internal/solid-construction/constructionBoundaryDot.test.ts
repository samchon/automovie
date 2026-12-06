import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";

import { constructionBoundaryDot } from "./constructionBoundaryDot";

describe("constructionBoundaryDot", () => {
  test("adds the products of the components", () => {
    assert.equal(constructionBoundaryDot([2, 3, 4], [5, -6, 7]), 20);
  });
});
