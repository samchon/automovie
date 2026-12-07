import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { isQuaternion } from "./isQuaternion";

describe("isQuaternion", (): void => {
  test("accepts a record of exactly the four numeric components", (): void => {
    assert.equal(isQuaternion({ x: 0, y: 0, z: 0, w: 1 }), true);
  });

  test("refuses an extra or missing key, a non-number component, an array and null", (): void => {
    assert.equal(isQuaternion({ x: 0, y: 0, z: 0, w: 1, s: 1 }), false);
    assert.equal(isQuaternion({ x: 0, y: 0, z: 0 }), false);
    assert.equal(isQuaternion({ x: 0, y: 0, z: 0, w: "1" }), false);
    assert.equal(isQuaternion([0, 0, 0, 1]), false);
    assert.equal(isQuaternion(null), false);
  });
});
