import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { horizontalDistance } from "./horizontalDistance";

describe("horizontalDistance", () => {
  test("measures on the ground plane, ignoring height", () => {
    assert.equal(horizontalDistance({ x: 3, y: 100, z: 4 }, { x: 0, y: -7, z: 0 }), 5);
  });
});
