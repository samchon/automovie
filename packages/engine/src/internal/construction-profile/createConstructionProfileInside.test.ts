
import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { createConstructionProfileInside } from "./createConstructionProfileInside";

describe("createConstructionProfileInside", () => {
  test("contains an interval within its owner, ends included", () => {
    assert.equal(createConstructionProfileInside([1, 2], [0, 3]), true);
    assert.equal(createConstructionProfileInside([0, 3], [0, 3]), true);
  });

  test("refuses an interval reaching past either end", () => {
    assert.equal(createConstructionProfileInside([-1, 2], [0, 3]), false);
    assert.equal(createConstructionProfileInside([1, 3.5], [0, 3]), false);
  });
});
