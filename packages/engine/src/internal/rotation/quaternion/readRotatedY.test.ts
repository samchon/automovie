import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { readRotatedY } from "./readRotatedY";

describe("readRotatedY", () => {
  test("returns only the Y coordinate", () => {
    assert.equal(readRotatedY(1, 2), 2);
  });
});
