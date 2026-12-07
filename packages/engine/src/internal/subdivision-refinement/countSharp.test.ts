import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { countSharp } from "./countSharp";

describe("countSharp", () => {
  test("counts the edges with positive sharpness", () => {
    assert.equal(countSharp([0, 0.5, 10, 0, 2]), 3);
    assert.equal(countSharp([]), 0);
  });
});
