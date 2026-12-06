import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";

import { constructionBoundaryClose } from "./constructionBoundaryClose";

describe("constructionBoundaryClose", () => {
  test("permits 32 ulps of the larger magnitude, or of one near zero", () => {
    assert.equal(constructionBoundaryClose(0, 2 ** -47), true);
    assert.equal(constructionBoundaryClose(0, 2 ** -46), false);
    assert.equal(constructionBoundaryClose(1024, 1024 + 2 ** -37), true);
    assert.equal(constructionBoundaryClose(1024, 1024 + 2 ** -36), false);
  });
});
