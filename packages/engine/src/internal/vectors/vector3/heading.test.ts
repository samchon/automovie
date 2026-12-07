import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { heading } from "./heading";

describe("heading", () => {
  test("reads the ground-plane angle from +Z toward +X in degrees", () => {
    assert.equal(heading({ x: 0, y: 5, z: 1 }), 0);
    assert.equal(heading({ x: 1, y: 0, z: 0 }), 90);
    assert.equal(heading({ x: -1, y: 0, z: 0 }), -90);
    assert.equal(heading({ x: 0, y: 0, z: -1 }), 180);
  });
});
