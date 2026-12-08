
import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { constructionBoundaryClose } from "./constructionBoundaryClose";

describe("constructionBoundaryClose", () => {
  test("permits 32 ulps of the larger magnitude, or of one near zero", () => {
    assert.equal(constructionBoundaryClose(0, 2 ** -47), true);
    assert.equal(constructionBoundaryClose(0, 2 ** -46), false);
    assert.equal(constructionBoundaryClose(1024, 1024 + 2 ** -37), true);
    assert.equal(constructionBoundaryClose(1024, 1024 + 2 ** -36), false);
  });
});
