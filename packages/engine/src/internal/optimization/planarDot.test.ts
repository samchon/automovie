import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { planarDot } from "./planarDot";

describe("planarDot", () => {
  test("sums the coordinate products", () => {
    assert.equal(planarDot({ x: 3, y: 2 }, { x: 1, y: 4 }), 11);
    assert.equal(planarDot({ x: 1, y: 0 }, { x: 0, y: 1 }), 0);
  });
});
