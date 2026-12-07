import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { radians } from "./radians";

describe("radians", () => {
  test("converts degrees to radians", () => {
    assert.equal(radians(180), Math.PI);
    assert.equal(radians(90), Math.PI / 2);
    assert.equal(radians(0), 0);
  });
});
