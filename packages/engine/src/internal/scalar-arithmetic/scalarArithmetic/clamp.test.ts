import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { clamp } from "./clamp";

describe("clamp", () => {
  test("limits a value to [low, high]", () => {
    assert.equal(clamp(-2, -1, 3), -1);
    assert.equal(clamp(0.5, -1, 3), 0.5);
    assert.equal(clamp(7, -1, 3), 3);
  });
});
