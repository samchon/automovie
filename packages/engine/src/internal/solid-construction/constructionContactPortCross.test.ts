
import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { constructionContactPortCross } from "./constructionContactPortCross";

describe("constructionContactPortCross", () => {
  test("reads the signed area of the parallelogram", () => {
    assert.equal(constructionContactPortCross([1, 0], [0, 1]), 1);
    assert.equal(constructionContactPortCross([0, 1], [1, 0]), -1);
    assert.equal(constructionContactPortCross([2, 4], [1, 2]), 0);
  });
});
