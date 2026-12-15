
import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { humanTypingFinger } from "./humanTypingFinger";

describe("humanTypingFinger", () => {
  test("has no finger for an unmapped key or more than one character", () => {
    assert.equal(humanTypingFinger("Q"), undefined);
    assert.equal(humanTypingFinger("é"), undefined);
    assert.equal(humanTypingFinger("qa"), undefined);
    assert.equal(humanTypingFinger(""), undefined);
  });
});
