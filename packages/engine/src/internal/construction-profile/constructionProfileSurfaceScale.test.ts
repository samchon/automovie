
import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { constructionProfileSurfaceScale } from "./constructionProfileSurfaceScale";

describe("constructionProfileSurfaceScale", () => {
  test("scales both components", () => {
    assert.deepEqual(constructionProfileSurfaceScale([0.25, -3], 1000), [250, -3000]);
  });
});
