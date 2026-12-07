
import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { constructionBoundaryDot } from "./constructionBoundaryDot";

describe("constructionBoundaryDot", () => {
  test("adds the products of the components", () => {
    assert.equal(constructionBoundaryDot([2, 3, 4], [5, -6, 7]), 20);
  });
});
