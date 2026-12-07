import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { scalar } from "./scalar";

describe("scalar", () => {
  test("carries the value and rate on x with zero y and z", () => {
    assert.deepEqual(scalar(2, -3), { value: { x: 2, y: 0, z: 0 }, rate: { x: -3, y: 0, z: 0 } });
  });
});
